// @vitest-environment node
/** Vekil uçlar: izin listesi, anahtar güvenliği, yedek yol, hız sınırı. fetch sahtedir. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { callTmdb } from "@/lib/tmdbServer";
import { createLimiter, guard } from "@/lib/rateLimit";
import { __resetForTests, handleSubtitlesRequest } from "@/lib/subtitlesServer";
import { clearTmdbCache, getMovieDetail, searchMulti, TmdbError } from "@/lib/tmdb";

const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const q = (o: Record<string, string>) => new URLSearchParams(o);

beforeEach(() => {
    fetchMock.mockReset();
    clearTmdbCache();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("TMDB_API_KEY", "gizli-anahtar");
});
afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
});

describe("TMDB vekili", () => {
    it("izinli isteği anahtarla iletir", async () => {
        fetchMock.mockResolvedValueOnce(json({ id: 603 }));
        expect(await callTmdb(q({ endpoint: "/movie/603", language: "tr-TR" }))).toEqual({ status: 200, data: { id: 603 } });
        const u = new URL(String(fetchMock.mock.calls[0][0]));
        expect(u.pathname).toBe("/3/movie/603");
        expect(u.searchParams.get("api_key")).toBe("gizli-anahtar");
    });

    it("vizyon tarihlerini tek başına ya da künyeyle verir", async () => {
        for (const append_to_response of ["release_dates", "credits,videos,release_dates"]) {
            fetchMock.mockResolvedValueOnce(json({ id: 1 }));
            expect((await callTmdb(q({ endpoint: "/movie/1", append_to_response }))).status).toBe(200);
        }
    });

    it.each<{ [k: string]: string }>([
        { endpoint: "/account" },
        { endpoint: "/movie/603/../../account" },
        { endpoint: "" },
        { endpoint: "/movie/603", api_key: "baska" },
        { endpoint: "/movie/603", foo: "1" },
        { endpoint: "/movie/603", constructor: "1" },
        { endpoint: "/movie/603", append_to_response: "account_states" },
        { endpoint: "/discover/movie", page: "501" },
        { endpoint: "/search/multi", query: "x".repeat(121) },
    ])("reddeder: %o", async (params) => {
        expect((await callTmdb(q(params))).status).toBe(400);
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("TMDB'nin kendi yanıtı (404, 401) yedek yola gitmez", async () => {
        fetchMock.mockResolvedValue(json({}, 404));
        expect((await callTmdb(q({ endpoint: "/movie/1" }))).status).toBe(404);
        fetchMock.mockResolvedValue(json({}, 401));
        expect((await callTmdb(q({ endpoint: "/movie/1" }))).status).toBe(502);
        expect(fetchMock).toHaveBeenCalledTimes(2);
        for (const [url] of fetchMock.mock.calls) expect(String(url)).toMatch(/^https:\/\/api\.themoviedb\.org/);
    });

    it("bağlantı kurulamazsa yedeği dener; o da düşerse anahtarsız 502", async () => {
        fetchMock.mockRejectedValueOnce(new TypeError("ağ")).mockResolvedValueOnce(json({ ok: 1 }));
        expect((await callTmdb(q({ endpoint: "/movie/1" }))).data).toEqual({ ok: 1 });
        fetchMock.mockRejectedValue(new TypeError("ağ"));
        const res = await callTmdb(q({ endpoint: "/movie/1" }));
        expect(res.status).toBe(502);
        expect(JSON.stringify(res)).not.toContain("gizli");
    });

    it("eski NEXT_PUBLIC_TMDB_KEY adını okur; hiçbiri yoksa 503", async () => {
        vi.stubEnv("TMDB_API_KEY", "");
        vi.stubEnv("NEXT_PUBLIC_TMDB_KEY", "eski");
        fetchMock.mockResolvedValueOnce(json({}));
        await callTmdb(q({ endpoint: "/movie/1" }));
        expect(String(fetchMock.mock.calls[0][0])).toContain("api_key=eski");
        vi.stubEnv("NEXT_PUBLIC_TMDB_KEY", "");
        expect((await callTmdb(q({ endpoint: "/movie/1" }))).status).toBe(503);
    });
});

describe("koruma", () => {
    it("sınır aşılınca bekleme süresi verir, pencere dolunca açılır", () => {
        const l = createLimiter(2, 1000);
        expect([l.check("a", 0), l.check("a", 1), l.check("a", 2), l.check("b", 2), l.check("a", 1000)]).toEqual([0, 0, 1, 0, 0]);
    });
    it("başka siteden gelen istek 403, sınır 429 + Retry-After", async () => {
        const l = createLimiter(1, 60_000);
        expect(guard(new Headers({ "sec-fetch-site": "cross-site" }), l)?.status).toBe(403);
        expect(guard(new Headers({ "sec-fetch-site": "same-origin" }), l)).toBeNull();
        const blocked = guard(new Headers(), l);
        expect(blocked?.status).toBe(429);
        expect(Number(blocked?.headers.get("Retry-After"))).toBeGreaterThan(0);
    });
    it("altyazı bağlantısı yabancı alan adına gösteriyorsa sunucu oraya gitmez", async () => {
        __resetForTests();
        vi.stubEnv("OPENSUBTITLES_KEY", "k");
        fetchMock.mockResolvedValue(json({ link: "https://opensubtitles.com.kotu.site/x" }));
        expect((await handleSubtitlesRequest("http://x/api/subtitles?file_id=5")).status).toBe(502);
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });
});

describe("istemci", () => {
    it("yok, ulaşılamadı ve yoğun ayrı hatalardır; hata önbelleğe girmez", async () => {
        for (const [status, kind] of [[404, "notfound"], [429, "busy"], [502, "server"]] as const) {
            fetchMock.mockResolvedValueOnce(json({}, status));
            await expect(searchMulti("a")).rejects.toMatchObject({ kind });
        }
        fetchMock.mockRejectedValueOnce(new TypeError("ağ"));
        await expect(searchMulti("a")).rejects.toBeInstanceOf(TmdbError);
        fetchMock.mockResolvedValueOnce(json({ results: [{ id: 1 }] }));
        expect(await searchMulti("a")).toHaveLength(1);
        await searchMulti("a");
        expect(fetchMock).toHaveBeenCalledTimes(5);
    });
    it("Türkçe boşluklar İngilizceden dolar, Türkçe olan korunur", async () => {
        fetchMock
            .mockResolvedValueOnce(json({ title: "Matris", overview: "", credits: { cast: [{ id: 1 }] }, videos: { results: [{ id: "v" }] } }))
            .mockResolvedValueOnce(json({ title: "Matrix", overview: "Text", credits: { cast: [] }, videos: { results: [] } }));
        expect(await getMovieDetail("1")).toMatchObject({ title: "Matris", overview: "Text", credits: { cast: [{ id: 1 }] } });
    });
});
