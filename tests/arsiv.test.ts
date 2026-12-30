/** Arşivin güvenliği: eski kayıt biçimi, bozuk depo, yedek geri yükleme. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as db from "@/lib/db";
import { mergeTables, parseBackup } from "@/lib/backup";
import { corruptLocalData, exportLocalData, LOCAL_STORE_KEY, replaceLocalData } from "@/lib/localClient";
import { loadLibrary, waitingCount } from "@/lib/library";
import { fold } from "@/lib/utils";

const U = "yerel-kullanici";
/** 2026-12 öncesi sürümün yazdığı deponun birebir biçimi: tam görsel adresleri, yer tutucu, eksik sütunlar. */
const ESKI = {
    watchlist: [
        { id: "a", user_id: U, tmdb_id: "603", type: "film", title: "The Matrix", poster_path: "https://image.tmdb.org/t/p/w500/m.jpg", added_at: "2026-08-01T10:00:00.000Z" },
        { id: "b", user_id: U, tmdb_id: "1", type: "film", title: "Afişsiz", poster_path: "data:image/svg+xml;base64,AAAA", added_at: "2026-08-02T10:00:00.000Z" },
    ],
    watched: [{ id: "c", user_id: U, tmdb_id: "1396", type: "dizi", title: "Breaking Bad", poster_path: "/b.jpg", watched_at: "2026-07-01T20:00:00.000Z" }],
    episodes: [
        { id: "d", user_id: U, series_id: "1396", season_number: 1, episode_number: 1, watched_at: "2026-06-01T20:00:00.000Z" },
        { id: "e", user_id: U, series_id: "1396", season_number: 0, episode_number: 3, watched_at: "2026-06-02T20:00:00.000Z" },
    ],
    ratings: [{ id: "f", user_id: U, tmdb_id: "603", type: "film", title: "The Matrix", poster_path: null, rating: 9, rated_at: "2026-08-03T10:00:00.000Z" }],
    watch_progress: [{ id: "g", user_id: U, tmdb_id: "1396", type: "dizi", title: "Breaking Bad", poster_path: "https://image.tmdb.org/t/p/w500/b.jpg", backdrop_path: "https://image.tmdb.org/t/p/original/x.jpg", progress: 640, duration: 0, season_number: 1, episode_number: 2, episode_title: "Cat's in the Bag", total_episodes: 62, watched_episodes: 1, updated_at: "2026-08-04T10:00:00.000Z" }],
    profiles: [{ id: U, username: "sinefil", avatar_emoji: "Clapperboard", notification_enabled: true, notification_time: "21:30", created_at: "2026-06-01T00:00:00.000Z", updated_at: "2026-06-01T00:00:00.000Z" }],
};
const eskiKur = () => window.localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(ESKI));

beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
});

describe("eski kayıt biçimi", () => {
    it("bütün tablolar kayıpsız okunur; tam adres ham yola çözülür, yer tutucu null olur", async () => {
        eskiKur();
        const lib = await loadLibrary();
        expect(lib.watchlist.map((i) => [i.id, i.posterPath])).toEqual([["1", null], ["603", "/m.jpg"]]);
        expect(lib.watched).toMatchObject([{ id: "1396", posterPath: "/b.jpg", watchedAt: "2026-07-01T20:00:00.000Z" }]);
        expect(lib.episodes).toHaveLength(2);
        expect(lib.rating.get("film:603")).toBe(9);
        expect(lib.progress).toMatchObject([{ tmdbId: "1396", season: 1, episode: 2, timeSpentSeconds: 640, posterPath: "/b.jpg", backdropPath: "/x.jpg" }]);
        expect(await db.getUserProfile()).toMatchObject({ username: "sinefil", avatar: "Clapperboard" });
        expect(await db.getNotificationSettings()).toMatchObject({ enabled: true, hour: 21, minute: 30 });
    });

    it("okumak depoyu değiştirmez; yeni yazım eski satırlara dokunmaz", async () => {
        eskiKur();
        await loadLibrary();
        expect(exportLocalData()).toEqual(ESKI);
        await db.addToWatchlist({ id: "27205", type: "film", title: "Inception", posterPath: "/i.jpg" });
        const after = exportLocalData();
        expect(after.watchlist).toHaveLength(3);
        expect(after.watchlist.slice(0, 2)).toEqual(ESKI.watchlist);
        expect({ ...after, watchlist: null }).toEqual({ ...ESKI, watchlist: null });
    });

    it("sezon 0 ilerlemesi kaybolmaz", async () => {
        await db.saveWatchProgress({ tmdbId: "5", type: "dizi", title: "X", posterPath: null, season: 0, episode: 1, updatedAt: "" });
        expect(await db.getWatchProgress("5", "dizi")).toMatchObject({ season: 0, episode: 1 });
    });
});

describe("yazma", () => {
    it("verilen izleme tarihini saklar; yeniden puanlama tarihi yeniler", async () => {
        await db.addToWatched({ id: "1", type: "film", title: "X", posterPath: null, watchedAt: "2020-01-02T00:00:00.000Z" });
        expect((await db.getWatched())[0].watchedAt).toBe("2020-01-02T00:00:00.000Z");
        eskiKur();
        await db.addRating("603", "film", 7, "The Matrix");
        const [r] = await db.getAllRatings();
        expect(r.rating).toBe(7);
        expect(r.ratedAt > "2026-08-03T10:00:00.000Z").toBe(true);
    });

    it("listeye aynı yapım iki kez girmez; çıkarma türü ayırır", async () => {
        const { id } = (await db.createCustomList("Liste"))!;
        const film = { id: "10", type: "film" as const, title: "A", posterPath: null };
        await db.addToCustomList(id, film);
        await db.addToCustomList(id, film);
        await db.addToCustomList(id, { ...film, type: "dizi" });
        expect((await db.getCustomLists())[0].items).toHaveLength(2);
        await db.removeFromCustomList(id, "10", "film");
        expect((await db.getCustomLists())[0].items.map((i: { type: string }) => i.type)).toEqual(["dizi"]);
    });

    it("1.000'den fazla bölüm eksiksiz okunur", async () => {
        await db.markEpisodesWatched("37854", Array.from({ length: 2300 }, (_, i) => ({ seasonNumber: 1, episodeNumber: i + 1 })));
        const all = await db.getAllWatchedEpisodes();
        expect(new Set(all.map((e) => e.episodeNumber)).size).toBe(2300);
        expect(await db.getWatchedEpisodes("37854")).toHaveLength(2300);
    });

    it("depo doluysa hata verir, eski veri durur", async () => {
        eskiKur();
        vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("dolu", "QuotaExceededError"); });
        vi.spyOn(console, "error").mockImplementation(() => {});
        await expect(db.addToWatchlist({ id: "9", type: "film", title: "Y", posterPath: null })).rejects.toBeTruthy();
        vi.restoreAllMocks();
        expect(exportLocalData()).toEqual(ESKI);
    });
});

describe("bozuk depo", () => {
    it("ham hali kenara alınır, sonraki yazım onu silmez", async () => {
        const yarim = JSON.stringify(ESKI).slice(0, 300);
        window.localStorage.setItem(LOCAL_STORE_KEY, yarim);
        expect(await db.getWatchlist()).toEqual([]);
        await db.addToWatchlist({ id: "9", type: "film", title: "Y", posterPath: null });
        expect(corruptLocalData()).toBe(yarim);
        expect(await db.getWatchlist()).toHaveLength(1);
    });

    it("kenara alınamıyorsa hiçbir şey yazılmaz", async () => {
        window.localStorage.setItem(LOCAL_STORE_KEY, "{yarım");
        vi.spyOn(console, "error").mockImplementation(() => {});
        const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("dolu"); });
        await expect(db.addToWatchlist({ id: "9", type: "film", title: "Y", posterPath: null })).rejects.toBeTruthy();
        spy.mockRestore();
        expect(window.localStorage.getItem(LOCAL_STORE_KEY)).toBe("{yarım");
    });

    it("tek bozuk tablo öbürlerini düşürmez", async () => {
        window.localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify({ ...ESKI, ratings: "bozuk" }));
        const lib = await loadLibrary();
        expect(lib.watchlist).toHaveLength(2);
        expect(lib.ratings).toEqual([]);
    });
});

describe("yedekten geri yükleme", () => {
    it("indirilen yedek boş tarayıcıda birebir açılır", async () => {
        eskiKur();
        const text = JSON.stringify(exportLocalData(), null, 2);
        window.localStorage.clear();
        const result = parseBackup(text);
        if (!result.ok) throw new Error(result.reason);
        expect(result.skipped).toBe(0);
        replaceLocalData(mergeTables(exportLocalData(), result.tables));
        expect(exportLocalData()).toEqual(ESKI);
    });

    it("birleştirme var olanı silmez, çakışmada yedek geçerlidir, ikinci kez yüklemek çoğaltmaz", async () => {
        await db.addToWatchlist({ id: "777", type: "film", title: "Yeni", posterPath: null });
        await db.addRating("603", "film", 3, "The Matrix");
        const result = parseBackup(JSON.stringify(ESKI));
        if (!result.ok) throw new Error(result.reason);
        for (let i = 0; i < 2; i++) replaceLocalData(mergeTables(exportLocalData(), result.tables));
        const lib = await loadLibrary();
        expect(lib.watchlist.map((i) => i.id).sort()).toEqual(["1", "603", "777"]);
        expect(lib.ratings).toHaveLength(1);
        expect(lib.rating.get("film:603")).toBe(9);
    });

    it.each([
        ["yarım dosya", JSON.stringify(ESKI).slice(0, 200)],
        ["boş dosya", ""],
        ["başka JSON", '{"name":"paket","version":"1.0"}'],
        ["dizi", "[1,2,3]"],
        ["null", "null"],
        ["bütün satırları geçersiz", '{"watchlist":[{"tmdb_id":"x"}],"ratings":[null,5]}'],
    ])("%s reddedilir", (_, text) => {
        const result = parseBackup(text);
        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.reason).toMatch(/[a-zçğıöşü]/);
    });

    it("geçersiz satır atlanır ve sayılır, geçerliler alınır", () => {
        const result = parseBackup(JSON.stringify({
            watchlist: [ESKI.watchlist[0], { tmdb_id: "../x", type: "film", title: "K" }, { ...ESKI.watchlist[1], type: "kitap" }, null],
            ratings: [{ ...ESKI.ratings[0], rating: 99 }],
            custom_list_items: [{ list_id: "yok", tmdb_id: "1", type: "film", title: "K" }],
            bilinmeyen: [{ a: 1 }],
        }));
        if (!result.ok) throw new Error(result.reason);
        expect(result.counts.watchlist).toBe(1);
        expect(result.counts.ratings).toBe(0);
        expect(result.skipped).toBe(5);
        expect(result.tables).not.toHaveProperty("bilinmeyen");
    });
});

describe("geri alma ve karşılaştırma", () => {
    it("silinen geçmiş kaydı geri gelince eski tarihini ve sırasını korur", async () => {
        const base = { type: "film" as const, posterPath: null, timeSpentSeconds: 60 };
        await db.saveWatchProgress({ ...base, tmdbId: "1", title: "Eski", updatedAt: "2026-01-01T10:00:00.000Z" });
        await db.saveWatchProgress({ ...base, tmdbId: "2", title: "Yeni", updatedAt: "2026-02-01T10:00:00.000Z" });
        const old = (await loadLibrary()).progress.find((p) => p.tmdbId === "1")!;
        await db.removeProgress("1", "film");
        await db.saveWatchProgress(old);
        const after = (await loadLibrary()).progress;
        expect(after.map((p) => p.tmdbId)).toEqual(["2", "1"]);
        expect(after[1].updatedAt).toBe("2026-01-01T10:00:00.000Z");
    });

    it("izlenen yapım listede dursa da bekleyen sayılmaz", async () => {
        const film = { id: "603", type: "film" as const, title: "Matrix", posterPath: null };
        await db.addToWatchlist(film);
        expect(waitingCount(await loadLibrary())).toBe(1);
        await db.markAsWatched(film);
        const lib = await loadLibrary();
        expect(waitingCount(lib)).toBe(0);
        expect(lib.watchlist).toHaveLength(1);
    });

    it("arama Türkçe I/ı ve İ/i farkına takılmaz", () => {
        expect(fold("Inception")).toBe(fold("inception"));
        expect(fold(" IŞIK ")).toBe(fold("ışık"));
        expect(fold("İkizler")).toBe(fold("IKIZLER"));
    });
});
