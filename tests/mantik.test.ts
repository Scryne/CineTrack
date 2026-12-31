/** Tarih, ilerleme, takvim, tür, istatistik, hatırlatıcı hesapları. */
import { resolveMode } from "@/lib/dataMode";
import { afterEach, describe, expect, it, vi } from "vitest";
import { addDays, ageAt, isKnownDate, noonOf, UNKNOWN_DATE, dayKey, daysFromToday, formatMinutes, hasAired, historyGroup, monthGrid, parseDay, relativeDay, releaseText, startOfWeek } from "@/lib/dates";
import { candidateSeasons, episodeName, neighbours, nextInSeason, seriesProgress } from "@/lib/progress";
import { genreIds, genreName, genresFor, translateGenre } from "@/lib/genres";
import { imagePath, imageUrl } from "@/lib/images";
import { computeStats, inYear, monthlyCounts, reviewYear, undatedCount } from "@/lib/stats";
import { findNextEpisode } from "@/lib/nextEpisode";
import { dateFor } from "@/lib/when";
import { getCinemaPersonality } from "@/lib/cinema-personality";
import { diary, episodesLabel, indexLibrary, lastWatchedAt, trackedSeriesIds } from "@/lib/library";
import { nextReminder, reminderMessage } from "@/lib/notifications";
import { filmDay, seasonsToLoad, seriesReleases } from "@/lib/schedule";
import { buildDiscoverParams, type TMDBEpisode, type TMDBSeasonDetail, type TMDBSeriesDetail } from "@/lib/tmdb";

const TODAY = new Date(2026, 11, 30, 15, 0); // çarşamba
const ep = (s: number, e: number, air_date: string | null = "2026-01-01") => ({ season_number: s, episode_number: e, air_date, name: `B${e}` }) as TMDBEpisode;
const season = (n: number, eps: TMDBEpisode[]) => ({ season_number: n, episodes: eps }) as TMDBSeasonDetail;
const series = (over: Partial<TMDBSeriesDetail> = {}) => ({
    id: 7, name: "Dizi", poster_path: "/p.jpg", status: "Returning Series",
    seasons: [
        { season_number: 0, episode_count: 5, air_date: "2020-01-01", name: "Özel" },
        { season_number: 1, episode_count: 10, air_date: "2025-01-01", name: "1" },
        { season_number: 2, episode_count: 8, air_date: "2026-12-01", name: "2" },
    ],
    last_episode_to_air: ep(2, 4, "2026-12-23"), next_episode_to_air: ep(2, 5, "2027-01-06"), ...over,
}) as TMDBSeriesDetail;
const seen = (s: number, from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => ({ seasonNumber: s, episodeNumber: from + i }));

describe("tarih", () => {
    it("gün metni yerel gün olarak okunur, geçersiz gün reddedilir", () => {
        expect(dayKey(parseDay("2026-12-30")!)).toBe("2026-12-30");
        expect(parseDay("2026-02-31")).toBeNull();
        expect(parseDay("")).toBeNull();
    });
    it("hafta pazartesi başlar; pazar günü de aynı haftadadır", () => {
        expect(dayKey(startOfWeek(new Date(2026, 11, 28, 9)))).toBe("2026-12-28");
        expect(dayKey(startOfWeek(new Date(2027, 0, 3, 23)))).toBe("2026-12-28");
    });
    it("ay ızgarası tam haftalardan oluşur", () => {
        const g = monthGrid(2027, 1);
        expect(g.length % 7).toBe(0);
        expect(g[0].getDay()).toBe(1);
        expect(g.filter((d) => d.getMonth() === 1)).toHaveLength(28);
    });
    it("göreli gün ve yayın durumu", () => {
        expect(relativeDay(addDays(TODAY, 1), TODAY)).toBe("yarın");
        expect(releaseText(addDays(TODAY, 1), TODAY)).toMatch(/^yarın çıkıyor, \d+ \S+ \d{4}$/);
        expect(releaseText(addDays(TODAY, 40), TODAY)).toMatch(/^\d+ \S+ \d{4} çıkıyor$/);
        expect(daysFromToday(new Date(2026, 11, 29, 23, 59), TODAY)).toBe(-1);
        expect(hasAired("2026-12-30", TODAY)).toBe(true);
        expect(hasAired("2026-12-31", TODAY)).toBe(false);
        expect(hasAired(null, TODAY)).toBe(false);
        expect(historyGroup(new Date(2026, 11, 29, 1).toISOString(), TODAY)).toBe("Dün");
        expect(formatMinutes(135)).toBe("2 sa 15 dk");
        expect(formatMinutes(0)).toBeNull();
        expect(ageAt("1990-12-31", TODAY)).toBe(35);
    });
});

describe("dizi ilerlemesi", () => {
    it("özel bölüm sayılmaz; yayınlanmamış bölüm kalan sayılmaz", () => {
        const p = seriesProgress(series(), [...seen(1, 1, 10), ...seen(0, 1, 5), ...seen(2, 1, 2)], TODAY);
        expect(p).toMatchObject({ total: 18, aired: 14, watched: 12, remaining: 2, caughtUp: false, finished: false });
    });
    it("güncel ile bitmiş ayrılır", () => {
        const all = [...seen(1, 1, 10), ...seen(2, 1, 4)];
        expect(seriesProgress(series(), all, TODAY).caughtUp).toBe(true);
        const ended = series({ status: "Ended", last_episode_to_air: ep(2, 8), next_episode_to_air: null });
        expect(seriesProgress(ended, all, TODAY).finished).toBe(false);
        expect(seriesProgress(ended, [...seen(1, 1, 10), ...seen(2, 1, 8)], TODAY).finished).toBe(true);
    });
    it("hiç yayınlanmamış dizi bitmiş sayılmaz", () => {
        const p = seriesProgress(series({ last_episode_to_air: null, seasons: [{ season_number: 1, episode_count: 6, air_date: "2027-05-01" }] as TMDBSeriesDetail["seasons"] }), [], TODAY);
        expect(p).toMatchObject({ aired: 0, remaining: 0, finished: false, caughtUp: false });
    });
    it("sıradaki bölüm son izlenenin arkasıdır; boşluk sonra gelir", () => {
        const s = season(1, [1, 2, 3, 4, 5].map((n) => ep(1, n)));
        expect(nextInSeason(s, [...seen(1, 2, 3)], TODAY)?.episode_number).toBe(4);
        expect(nextInSeason(s, [...seen(1, 2, 5)], TODAY)?.episode_number).toBe(1);
        expect(nextInSeason(s, seen(1, 1, 5), TODAY)).toBeNull();
        expect(nextInSeason(season(1, [ep(1, 1), ep(1, 2, "2027-01-06")]), seen(1, 1, 1), TODAY)).toBeNull();
    });
    it("sezonlar arasında süren numaralar (anime) çalışır", () => {
        const s = season(21, [892, 893, 894].map((n) => ep(21, n)));
        expect(nextInSeason(s, seen(21, 892, 892), TODAY)?.episode_number).toBe(893);
    });
    it("aday sezon en ileride izlenenden başlar", () => {
        const watched = [...seen(1, 1, 3), ...seen(2, 1, 1)];
        expect(candidateSeasons(seriesProgress(series(), watched, TODAY), watched)).toEqual([2, 1]);
    });
    it("komşu bölüm: sezon sınırı, yanlış sezonun verisi, yayınlanmamış sezon", () => {
        const s1 = season(1, seen(1, 1, 10).map((e) => ep(1, e.episodeNumber)));
        expect(neighbours(series(), s1, 1, 10).next).toEqual({ seasonNumber: 2, episodeNumber: 1 });
        expect(neighbours(series(), null, 2, 1).prev).toEqual({ seasonNumber: 1, episodeNumber: 10 });
        // Kullanıcı 1. sezonun listesine bakarken 2. sezonu izliyor: komşular uydurulmaz.
        expect(neighbours(series(), s1, 2, 3).next).toBeNull();
        const future = series({ seasons: [series().seasons[1], { ...series().seasons[2], air_date: "2999-01-01" }] });
        expect(neighbours(future, s1, 1, 10).next).toBeNull();
    });
});

describe("bölüm bölüm durum", () => {
    const marks = (over: Partial<TMDBSeriesDetail>, watched: { seasonNumber: number; episodeNumber: number }[], n = 2) =>
        seriesProgress(series(over), watched, TODAY).seasons.find((s) => s.seasonNumber === n)!.marks.join(" ");
    it("şerit gerçek bölüm numarasını çizer: yalnız 3. bölüm izlendiyse üçüncü kare dolar", () => {
        expect(marks({}, seen(2, 3, 3))).toBe("open open seen open unaired unaired unaired unaired");
    });
    it("erken işaretlenen bölüm kendi yerinde durur, aradaki yayınlanmamış kalır", () => {
        expect(marks({}, seen(2, 7, 7))).toBe("open open open open unaired unaired seen unaired");
    });
    it("numarası sezonlar arasında süren dizide yer kaymaz", () => {
        const anime = { last_episode_to_air: ep(2, 14, "2026-12-23"), next_episode_to_air: null };
        expect(marks(anime, seen(2, 12, 12))).toBe("open seen open open unaired unaired unaired unaired");
    });
    it("TMDB sezonu yeniden numaralarsa eski işaret kaybolmaz", () => {
        const p = seriesProgress(series(), [...seen(2, 1, 2), ...seen(2, 40, 40)], TODAY).seasons[1];
        expect(p.watched).toBe(3);
        expect(p.marks).toHaveLength(8);
    });
});

describe("sıradaki bölüm ve yarım kalan kayıt", () => {
    afterEach(() => void vi.unstubAllGlobals());
    const answer = () =>
        vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
            const n = Number(decodeURIComponent(String(input)).match(/season\/(\d+)/)?.[1]);
            return new Response(JSON.stringify(season(n, (n === 1 ? seen(1, 1, 10) : seen(2, 1, 4)).map((e) => ep(n, e.episodeNumber)))));
        }));
    const next = async (watched: ReturnType<typeof seen>, resume: { season: number; episode: number }) => {
        answer();
        const e = await findNextEpisode("7", seriesProgress(series(), watched, TODAY), watched, resume);
        return e && `S${e.season_number} B${e.episode_number}`;
    };
    it("yarım kalan bölüm izlenmediyse öne geçer", async () => {
        expect(await next(seen(1, 1, 3), { season: 1, episode: 4 })).toBe("S1 B4");
    });
    it("ondan sonrakiler izlendiyse kayıt eskimiştir: sıradaki, son izlenenin arkası", async () => {
        expect(await next([...seen(1, 1, 3), ...seen(1, 5, 7)], { season: 1, episode: 4 })).toBe("S1 B8");
        expect(await next([...seen(1, 1, 3), ...seen(2, 1, 2)], { season: 1, episode: 4 })).toBe("S2 B3");
    });
});

describe("takvim", () => {
    it("filmde Türkiye vizyonu varsa o gün, yoksa ana tarih ve öyle olduğu", () => {
        const dates = (iso_3166_1: string, ...d: [string, number][]) => ({ iso_3166_1, release_dates: d.map(([release_date, type]) => ({ release_date, type })) });
        const release_dates = { results: [dates("US", ["2027-01-08T00:00:00.000Z", 3]), dates("TR", ["2027-03-01T00:00:00.000Z", 4], ["2027-01-22T00:00:00.000Z", 3])] };
        expect(filmDay({ release_date: "2027-01-08", release_dates })).toEqual({ day: "2027-01-22", local: true });
        // Yalnız dijital tarihi olan TR kaydı vizyon sayılmaz.
        expect(filmDay({ release_date: "2027-01-08", release_dates: { results: [dates("TR", ["2027-03-01T00:00:00.000Z", 4])] } })).toEqual({ day: "2027-01-08", local: false });
        expect(filmDay({ release_date: "2027-01-08" })).toEqual({ day: "2027-01-08", local: false });
        expect(filmDay({ release_date: "" })).toBeNull();
    });
    it("tarihsiz bölüm girmez; süren ve son sezon yüklenir", () => {
        expect(seriesReleases(series(), [season(2, [ep(2, 5, "2027-01-06"), ep(2, 6, null)])])).toMatchObject([{ day: "2027-01-06", episodeNumber: 5, title: "Dizi" }]);
        expect(seasonsToLoad(series(), TODAY)).toEqual([2]);
        expect(seasonsToLoad(series({ status: "Ended", next_episode_to_air: null, last_episode_to_air: ep(2, 8, "2019-01-01") }), TODAY)).toEqual([]);
    });
});

describe("tür", () => {
    it("aynı tür film ve dizide doğru kimliğe gider, dizide olmayan düşer", () => {
        expect(genreIds(["aksiyon", "macera", "korku"], "film")).toEqual([28, 12, 27]);
        expect(genreIds(["aksiyon", "macera", "korku"], "dizi")).toEqual([10759]);
        expect(genresFor("dizi").every((g) => g.dizi !== undefined)).toBe(true);
        expect(translateGenre(28, "dizi")).toBe(10759);
        expect(translateGenre(27, "dizi")).toBeNull();
        expect(genreName({ id: 10765, name: "Sci-Fi & Fantasy" })).toBe("Bilim kurgu ve fantastik");
    });
    it("keşfet parametreleri türe uyar", () => {
        const f = { sortBy: "revenue" as const, runtimeMin: 90, yearFrom: 2020, yearTo: 2010 };
        expect(buildDiscoverParams(f, "dizi", TODAY)).toEqual({ sort_by: "popularity.desc", page: "1", "first_air_date.gte": "2010-01-01", "first_air_date.lte": "2020-12-31" });
        expect(buildDiscoverParams(f, "film", TODAY)).toMatchObject({ sort_by: "revenue.desc", "with_runtime.gte": "90" });
        expect(buildDiscoverParams({ sortBy: "release_date" }, "film", TODAY)["primary_release_date.lte"]).toBe("2026-12-30");
    });
});

describe("görsel yolu", () => {
    it("eski tam adres ve ham yol aynı yere çıkar, gerisi reddedilir", () => {
        expect(imagePath("https://image.tmdb.org/t/p/original/a-B_1.jpg")).toBe("/a-B_1.jpg");
        expect(imagePath("/a.jpg")).toBe("/a.jpg");
        for (const bad of ["data:image/svg+xml;base64,AA", "https://baska.site/a.jpg", "/../x", "", null]) expect(imagePath(bad)).toBeNull();
        expect(imageUrl("/a.jpg", 200)).toBe("https://image.tmdb.org/t/p/w342/a.jpg");
    });
});

const w = (id: string, type: "film" | "dizi", watchedAt: string) => ({ id, type, title: id, posterPath: null, watchedAt });
const we = (seriesId: string, s: number, e: number, watchedAt = "2026-05-05T12:00:00.000Z") => ({ seriesId, seasonNumber: s, episodeNumber: e, watchedAt });

describe("istatistik", () => {
    it("film süresi yalnız filmlerle ortalanır, eksik bilgi ortalamayla tamamlanır", () => {
        const watched = [w("1", "film", "2026-05-05T12:00:00.000Z"), w("2", "film", "2025-05-05T12:00:00.000Z"), w("9", "dizi", "2026-05-05T12:00:00.000Z")];
        const s = computeStats(watched, [we("9", 1, 1), we("9", 0, 1)], new Map([["1", { runtime: 100, genres: [{ id: 18, name: "Drama" }] }]]), new Map([["9", { episodeMinutes: 30, genres: [{ id: 18, name: "Dram" }] }]]));
        expect(s).toMatchObject({ films: 2, series: 1, episodes: 1, minutes: 230, estimated: true, genres: [{ name: "Dram", count: 2 }] });
        const y = inYear(watched, [we("9", 1, 1)], 2026);
        expect(y.watched).toHaveLength(2);
        expect(monthlyCounts(y.watched, y.episodes)[4]).toBe(2);
    });
    it("puanı olmayan kullanıcı düşük puancı sayılmaz", () => {
        expect(getCinemaPersonality({ films: 20, series: 0, episodes: 0, averageRating: null, topGenre: null }).label).toBe("Film Sever");
        expect(getCinemaPersonality({ films: 20, series: 0, episodes: 0, averageRating: 3, topGenre: null }).label).toBe("Cesur Kaşif");
    });
});

describe("tarihi bilinmeyen kayıt", () => {
    it("seçim doğru tarihe çevrilir", () => {
        expect(dateFor("bugun", "2020-01-01")).toBeUndefined();
        expect(dayKey(new Date(dateFor("yayin", "2020-01-01")!))).toBe("2020-01-01");
        expect(dateFor("yayin", null)).toBe(UNKNOWN_DATE);
        expect(dateFor("bilinmiyor", "2020-01-01")).toBe(UNKNOWN_DATE);
        expect(isKnownDate(UNKNOWN_DATE) || isKnownDate("bozuk") || isKnownDate(null)).toBe(false);
        expect(isKnownDate(noonOf("1994-09-22"))).toBe(true);
    });
    it("izlenmiş sayılır ama yıla, aya, günlüğe ve son izlenene girmez", () => {
        const episodes = [we("9", 1, 1, UNKNOWN_DATE), we("9", 1, 2, UNKNOWN_DATE), we("5", 1, 1)];
        const watched = [w("9", "dizi", UNKNOWN_DATE), w("3", "film", UNKNOWN_DATE)];
        const lib = indexLibrary({ watchlist: [], watched, episodes, ratings: [], progress: [], lists: [], tags: [] });
        expect(computeStats(watched, episodes, new Map(), new Map()).episodes).toBe(3);
        expect(inYear(watched, episodes, 1970)).toEqual({ watched: [], episodes: [] });
        expect(inYear(watched, episodes, 2026).episodes).toHaveLength(1);
        expect(monthlyCounts(watched, episodes).reduce((a, b) => a + b)).toBe(1);
        expect(undatedCount(watched, episodes)).toBe(3);
        expect(diary(lib).map((d) => d.id)).toEqual(["5"]);
        expect(lastWatchedAt(lib, "9")).toBeNull();
        expect(trackedSeriesIds(lib)).toEqual(["5", "9"]);
    });
});

describe("boş arşiv", () => {
    const none = { watchlist: [], watched: [], episodes: [], ratings: [], progress: [], lists: [], tags: [] };
    it("yalnız özel listesi ya da etiketi olan kullanıcı boş sayılmaz", () => {
        expect(indexLibrary(none).isEmpty).toBe(true);
        expect(indexLibrary({ ...none, lists: [{ id: "l", name: "Kış", items: [] }] as never }).isEmpty).toBe(false);
        expect(indexLibrary({ ...none, tags: [{ id: "t", tag: "gece", type: "film", tmdb_id: "1" }] as never }).isEmpty).toBe(false);
    });
});

describe("günlük", () => {
    const lib = indexLibrary({
        watchlist: [{ id: "8", type: "dizi", title: "Bekleyen", posterPath: null, addedAt: "2026-01-01T00:00:00.000Z" }],
        watched: [w("1", "film", "2026-05-06T12:00:00.000Z"), w("9", "dizi", "2026-05-05T12:00:00.000Z")],
        episodes: [we("9", 1, 2), we("9", 1, 1), we("9", 1, 3)], ratings: [], progress: [], lists: [], tags: [],
    });
    it("bölümler dizi başına toplanır, dizi iki kez görünmez", () => {
        expect(diary(lib).map((d) => [d.day, d.type, d.episodes.length])).toEqual([["2026-05-06", "film", 0], ["2026-05-05", "dizi", 3]]);
        expect(trackedSeriesIds(lib)).toEqual(["9", "8"]);
    });
    it("bölüm etiketi", () => {
        expect(episodesLabel(seen(1, 3, 3))).toBe("S1 B3");
        expect(episodesLabel(seen(1, 1, 3))).toBe("S1 B1–B3");
        expect(episodesLabel([...seen(1, 1, 1), ...seen(1, 4, 4)])).toBe("S1, 2 bölüm");
        expect(episodesLabel([...seen(1, 1, 1), ...seen(2, 1, 1)])).toBe("2 bölüm");
    });
});

describe("hatırlatıcı", () => {
    const s = { enabled: true, hour: 20, minute: 0 };
    it("saati gelmediyse bekler, geçtiyse hemen, bugün gösterildiyse yarın", () => {
        expect(nextReminder(s, null, TODAY)).toBe(5 * 3600_000);
        expect(nextReminder({ ...s, hour: 9 }, "2026-12-29", TODAY)).toBe(0);
        expect(nextReminder({ ...s, hour: 9 }, "2026-12-30", TODAY)).toBe(18 * 3600_000);
    });
    it("bugünün yayınlarını adıyla söyler", () => {
        const r = { day: "2026-12-30", type: "dizi" as const, id: "1", title: "Silo", posterPath: null, seasonNumber: 3, episodeNumber: 2 };
        expect(reminderMessage([r], 0)).toMatchObject({ title: "Bugün çıkıyor", body: "Silo S3 B2", url: "/takvim" });
        expect(reminderMessage([], 4).body).toContain("4 dizin");
    });
});

describe("veri modu", () => {
    it("yalnız açıkça istenirse Supabase; boş ya da tanınmayan değer yereldir", () => {
        expect(resolveMode("supabase")).toBe("supabase");
        for (const v of [undefined, "", "local", "bulut"]) expect(resolveMode(v)).toBe("local");
    });
});

describe('bölüm adı', () => {
    it('yanında zaten yazan numarayı yinelemez, adsız bölümü boş bırakır', () => {
        expect(episodeName('1. Bölüm: Dişi Şahin')).toBe('Dişi Şahin')
        expect(episodeName('Episode 4 - Kapı')).toBe('Kapı')
        expect(episodeName('3. Bölüm')).toBe('')
        expect(episodeName('Bölüm 7: ')).toBe('')
        expect(episodeName('Ozymandias')).toBe('Ozymandias')
    })
})

describe('özet yılı', () => {
    const film = (watchedAt: string) => ({ id: '1', type: 'film' as const, title: 'A', posterPath: null, watchedAt })
    it('ocakta geçen yıla, öteki aylarda bu yıla bakar; kayıt yoksa son dolu yıla döner', () => {
        const rows = [film('2026-05-05T12:00:00.000Z'), film('2027-01-02T12:00:00.000Z')]
        expect(reviewYear(rows, [], new Date(2027, 0, 3))).toBe(2026)
        expect(reviewYear(rows, [], new Date(2027, 1, 3))).toBe(2027)
        expect(reviewYear(rows.slice(0, 1), [], new Date(2029, 5, 3))).toBe(2026)
        expect(reviewYear([], [], new Date(2027, 0, 3))).toBe(2027)
    })
})
