/** Büyük arşiv: hiçbir yapım sessizce düşmez; toplu işarette tarih seçilir. fetch sahtedir. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as db from "@/lib/db";
import { markEpisodes } from "@/lib/actions";
import { mergeTables, parseBackup } from "@/lib/backup";
import { exportLocalData } from "@/lib/localClient";
import { loadLibrary } from "@/lib/library";
import { loadReleases, loadSeriesDetails } from "@/lib/schedule";
import { clearTmdbCache, type TMDBSeriesSummary } from "@/lib/tmdb";
import { setAsker, type When } from "@/lib/when";

const episode = (s: number, e: number, air_date: string) => ({ season_number: s, episode_number: e, air_date, name: "" });
const show = (id: number) => ({
    id, name: `Dizi ${id}`, poster_path: null, status: "Returning Series",
    seasons: [{ season_number: 1, episode_count: 3, air_date: "2026-01-01", name: "1" }],
    last_episode_to_air: episode(1, 2, "2026-01-08"), next_episode_to_air: episode(1, 3, "2999-01-15"),
});

beforeEach(() => {
    window.localStorage.clear();
    clearTmdbCache();
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
        const url = decodeURIComponent(String(input));
        const [, kind, id, rest] = url.match(/\/(tv|movie)\/(\d+)(\/season)?/)!;
        if (kind === "movie") return new Response(JSON.stringify({ id: Number(id), title: `Film ${id}`, release_date: "2999-02-01", poster_path: null }));
        return new Response(JSON.stringify(rest ? { season_number: 1, episodes: [episode(1, 3, "2999-01-15")] } : show(Number(id))));
    }));
});
afterEach(() => {
    vi.unstubAllGlobals();
    setAsker(null);
});

describe("40 sınırı kalktı", () => {
    it("65 dizi ve 70 filmin hepsi takvime girer", async () => {
        const ids = Array.from({ length: 65 }, (_, i) => String(i + 1));
        const { series, failed } = await loadSeriesDetails(ids);
        expect([series.length, failed]).toEqual([65, 0]);
        const { releases } = await loadReleases(series, Array.from({ length: 70 }, (_, i) => String(1000 + i)));
        expect(releases.filter((r) => r.type === "dizi")).toHaveLength(65);
        expect(releases.filter((r) => r.type === "film")).toHaveLength(70);
        expect(releases.find((r) => r.type === "film")).toMatchObject({ local: false });
    });
});

describe("toplu işarette tarih", () => {
    const refs = [{ seasonNumber: 1, episodeNumber: 1, airDate: "2026-01-01" }, { seasonNumber: 1, episodeNumber: 2, airDate: "2026-01-08" }];
    const mark = async (when: When | null, episodes = refs) => {
        const asked = vi.fn(async () => when);
        setAsker(asked);
        const result = await markEpisodes(show(7) as unknown as TMDBSeriesSummary, episodes, await loadLibrary(), "S1");
        return { asked, result, days: (await db.getWatchedEpisodes("7")).map((e) => e.watchedAt.slice(0, 10)).sort() };
    };
    it("yayın tarihi ve bilinmiyor seçimi kayda böyle yazılır", async () => {
        expect((await mark("yayin")).days).toEqual(["2026-01-01", "2026-01-08"]);
        window.localStorage.clear();
        expect((await mark("bilinmiyor")).days).toEqual(["1970-01-01", "1970-01-01"]);
    });
    it("vazgeçince hiçbir şey yazılmaz", async () => {
        expect(await mark(null)).toMatchObject({ result: null, days: [] });
    });
    it("tek bölümde sorulmaz, bugün yazılır", async () => {
        const { asked, days } = await mark(null, refs.slice(0, 1));
        expect(asked).not.toHaveBeenCalled();
        expect(days).toEqual([new Date().toISOString().slice(0, 10)]);
    });
    it("bilinmeyen tarihli kayıt yedeğe girer ve aynen geri yüklenir", async () => {
        await mark("bilinmiyor");
        const saved = exportLocalData();
        const parsed = parseBackup(JSON.stringify(saved));
        if (!parsed.ok) throw new Error("yedek okunamadı");
        expect(mergeTables({}, parsed.tables).episodes).toEqual(saved.episodes);
    });
});
