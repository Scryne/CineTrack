// ==========================================
// CineTrack - TMDB istemcisi (tarayıcı → /api/tmdb)
// ==========================================
import type { MediaType } from '@/types'

const LANGUAGE = "tr-TR";
const FALLBACK_LANGUAGE = "en-US";
const TIMEOUT_MS = 15_000;
const CACHE_MS = 5 * 60 * 1000;
const CACHE_MAX = 1500;

/** Ekranın doğru şeyi söyleyebilmesi için hatanın türü: "yok" ile "ulaşılamadı" aynı şey değildir. */
export class TmdbError extends Error {
    constructor(public kind: 'notfound' | 'offline' | 'busy' | 'server') {
        super(`TMDB: ${kind}`);
        this.name = 'TmdbError';
    }
}

// Aynı adres 5 dakika içinde bir kez çekilir; aynı anda isteyenler tek isteği paylaşır.
const cache = new Map<string, { at: number; promise: Promise<unknown> }>();

export function clearTmdbCache() {
    cache.clear();
}

async function request(url: string): Promise<unknown> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
        const res = await fetch(url, { signal: controller.signal });
        if (res.status === 404) throw new TmdbError('notfound');
        if (res.status === 429) throw new TmdbError('busy');
        if (!res.ok) throw new TmdbError('server');
        return await res.json();
    } catch (error) {
        throw error instanceof TmdbError ? error : new TmdbError('offline');
    } finally {
        clearTimeout(timer);
    }
}

async function tmdbFetch<T>(endpoint: string, params: Record<string, string> = {}): Promise<T> {
    const url = `/api/tmdb?${new URLSearchParams({ endpoint, language: LANGUAGE, ...params })}`;
    const hit = cache.get(url);
    if (hit && Date.now() - hit.at < CACHE_MS) return hit.promise as Promise<T>;
    const promise = request(url);
    if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value as string);
    cache.set(url, { at: Date.now(), promise });
    promise.catch(() => {
        if (cache.get(url)?.promise === promise) cache.delete(url);
    });
    return promise as Promise<T>;
}

/**
 * Türkçe içerik boşsa İngilizce fallback ile tekrar çeker.
 * overview veya biography alanları kontrol edilir.
 */
async function tmdbFetchWithFallback<T extends object>(
    endpoint: string,
    params: Record<string, string> = {}
): Promise<T> {
    type Fillable = {
        overview?: string;
        biography?: string;
        credits?: { cast?: unknown[] };
        videos?: { results?: unknown[] };
    };
    const data = (await tmdbFetch<T>(endpoint, params)) as T & Fillable;
    const missing =
        (data.overview !== undefined && !data.overview?.trim()) ||
        (data.biography !== undefined && !data.biography?.trim()) ||
        (data.credits !== undefined && !data.credits?.cast?.length) ||
        (data.videos !== undefined && !data.videos?.results?.length);
    if (!missing) return data;

    // İngilizce yanıt yalnız boşlukları doldurur; gelmezse Türkçe olanla yetinilir.
    const en = await tmdbFetch<Fillable>(endpoint, { ...params, language: FALLBACK_LANGUAGE }).catch(() => null);
    if (!en) return data;
    return {
        ...data,
        ...(data.overview !== undefined && !data.overview?.trim() ? { overview: en.overview ?? '' } : {}),
        ...(data.biography !== undefined && !data.biography?.trim() ? { biography: en.biography ?? '' } : {}),
        ...(data.credits !== undefined && !data.credits?.cast?.length && en.credits ? { credits: en.credits } : {}),
        ...(data.videos !== undefined && !data.videos?.results?.length && en.videos ? { videos: en.videos } : {}),
    };
}

// ==========================================
// API Response Tipleri (TMDB'ye özgü raw tipler)
// ==========================================

export interface DiscoverFilters {
    genreIds?: number[];
    yearFrom?: number;
    yearTo?: number;
    ratingMin?: number;
    runtimeMin?: number;
    runtimeMax?: number;
    language?: string;
    sortBy?: 'popularity' | 'rating' | 'release_date' | 'revenue';
    page?: number;
}

export interface TMDBMultiSearchResult {
    id: number;
    media_type: "movie" | "tv" | "person";
    title?: string;
    name?: string;
    poster_path: string | null;
    profile_path?: string | null;
    overview?: string;
    release_date?: string;
    first_air_date?: string;
    vote_average?: number;
    known_for_department?: string;
}

export interface TMDBMovieResult {
    id: number;
    title: string;
    original_title: string;
    overview: string;
    poster_path: string | null;
    backdrop_path: string | null;
    release_date: string;
    vote_average: number;
    vote_count: number;
    genre_ids: number[];
}

export interface TMDBSeriesResult {
    id: number;
    name: string;
    original_name: string;
    overview: string;
    poster_path: string | null;
    backdrop_path: string | null;
    first_air_date: string;
    vote_average: number;
    vote_count: number;
    genre_ids: number[];
}

export interface TMDBMovieDetail {
    id: number;
    title: string;
    original_title: string;
    overview: string;
    poster_path: string | null;
    backdrop_path: string | null;
    release_date: string;
    vote_average: number;
    vote_count: number;
    genres: { id: number; name: string }[];
    runtime: number | null;
    tagline: string | null;
    imdb_id: string | null;
    credits: {
        cast: TMDBCastMember[];
    };
    videos: {
        results: TMDBVideo[];
    };
    similar?: {
        results: TMDBMovieResult[];
    };
    release_dates?: { results: { iso_3166_1: string; release_dates: { release_date: string; type: number }[] }[] };
}
export type TMDBMovieSummary = Omit<TMDBMovieDetail, "credits" | "videos" | "similar">;

export interface TMDBSeriesDetail {
    id: number;
    name: string;
    original_name: string;
    overview: string;
    poster_path: string | null;
    backdrop_path: string | null;
    first_air_date: string;
    last_air_date: string | null;
    episode_run_time: number[];
    vote_average: number;
    vote_count: number;
    genres: { id: number; name: string }[];
    number_of_seasons: number;
    number_of_episodes: number;
    status: string;
    seasons: TMDBSeasonSummary[];
    networks?: { id: number; name: string; logo_path: string | null }[];
    next_episode_to_air?: TMDBEpisode | null;
    last_episode_to_air?: TMDBEpisode | null;
    credits: {
        cast: TMDBCastMember[];
    };
    videos: {
        results: TMDBVideo[];
    };
}

export type TMDBSeriesSummary = Omit<TMDBSeriesDetail, "credits" | "videos">;

export interface TMDBSeasonDetail {
    id: number;
    season_number: number;
    name: string;
    overview: string;
    poster_path: string | null;
    air_date: string | null;
    episodes: TMDBEpisode[];
}

export interface TMDBSeasonSummary {
    id: number;
    season_number: number;
    name: string;
    overview: string;
    poster_path: string | null;
    air_date: string | null;
    episode_count: number;
}

export interface TMDBCastMember {
    id: number;
    name: string;
    character: string;
    profile_path: string | null;
    order: number;
}

export interface TMDBVideo {
    id: string;
    key: string;
    name: string;
    site: string;
    type: string;
}

export interface TMDBEpisode {
    id: number;
    episode_number: number;
    season_number: number;
    name: string;
    overview: string;
    air_date: string | null;
    still_path: string | null;
    vote_average: number;
    runtime: number | null;
    show_id?: number;
}

export interface TMDBPersonDetail {
    id: number;
    name: string;
    profile_path: string | null;
    biography: string;
    birthday: string | null;
    deathday: string | null;
    place_of_birth: string | null;
    known_for_department: string;
    combined_credits: {
        cast: TMDBPersonCredit[];
    };
}

export interface TMDBPersonCredit {
    id: number;
    media_type: "movie" | "tv";
    title?: string;
    name?: string;
    character: string;
    poster_path: string | null;
    release_date?: string;
    first_air_date?: string;
    vote_average: number;
    vote_count?: number;
}

// ==========================================
// Uçlar
// ==========================================
type ListResponse<T> = { page: number; results: T[]; total_pages: number; total_results: number };
type AnyResult = TMDBMovieResult | TMDBSeriesResult;

const path = (type: MediaType) => (type === "film" ? "movie" : "tv");
const list = async <T>(endpoint: string, params?: Record<string, string>): Promise<T[]> =>
    (await tmdbFetch<ListResponse<T>>(endpoint, params)).results ?? [];

export const searchMulti = (query: string) => list<TMDBMultiSearchResult>("/search/multi", { query });
export const getTrendingMovies = () => list<TMDBMovieResult>("/trending/movie/week");
export const getTrendingSeries = () => list<TMDBSeriesResult>("/trending/tv/week");
/** Haftanın bütün trendleri; kişi sonuçları ayıklanır. */
export const getTrendingAll = async () =>
    (await list<AnyResult & { media_type?: string }>("/trending/all/week")).filter((r) => r.media_type !== "person");

export const getMovieDetail = (id: string) =>
    tmdbFetchWithFallback<TMDBMovieDetail>(`/movie/${id}`, { append_to_response: "credits,videos,release_dates" });
export const getSeriesDetail = (id: string) =>
    tmdbFetchWithFallback<TMDBSeriesDetail>(`/tv/${id}`, { append_to_response: "credits,videos" });
/** Künyesiz, tek istek: takip listesi ve takvim yüzlerce yapım yükler, oyuncu ve video gerekmez. */
export const getSeriesSummary = (id: string) => tmdbFetch<TMDBSeriesSummary>(`/tv/${id}`);
export const getMovieDates = (id: string) =>
    tmdbFetch<TMDBMovieSummary>(`/movie/${id}`, { append_to_response: "release_dates" });
export const getSeriesExternalIds = (id: string) =>
    tmdbFetch<{ imdb_id: string | null }>(`/tv/${id}/external_ids`);
export const getSeasonDetail = (seriesId: string, seasonNumber: number) =>
    tmdbFetch<TMDBSeasonDetail>(`/tv/${seriesId}/season/${seasonNumber}`);
export const getPersonDetail = (id: string) =>
    tmdbFetchWithFallback<TMDBPersonDetail>(`/person/${id}`, { append_to_response: "combined_credits" });

export const getSimilar = (id: string, type: MediaType) => list<AnyResult>(`/${path(type)}/${id}/similar`);
export const getRecommendations = (id: string, type: MediaType) =>
    list<AnyResult>(`/${path(type)}/${id}/recommendations`);

/** Verilen türlerden herhangi birinde, yüksek puanlı yapımlar ("|" = veya; virgül hepsini birden isterdi). */
export const getByGenres = (genreIds: number[], type: MediaType) =>
    list<AnyResult>(`/discover/${path(type)}`, {
        with_genres: genreIds.join("|"),
        sort_by: "vote_average.desc",
        "vote_average.gte": "7",
        "vote_count.gte": "300",
    });

export const getAiringToday = () => list<TMDBSeriesResult>("/tv/airing_today", { timezone: "Europe/Istanbul" });
export const getUpcomingMovies = () => list<TMDBMovieResult>("/movie/upcoming", { region: "TR" });

// ==========================================
// Keşfet
// ==========================================
const SORT: Record<NonNullable<DiscoverFilters["sortBy"]>, [string, string]> = {
    popularity: ["popularity.desc", "popularity.desc"],
    rating: ["vote_average.desc", "vote_average.desc"],
    release_date: ["primary_release_date.desc", "first_air_date.desc"],
    revenue: ["revenue.desc", "popularity.desc"], // dizide hasılat yok
};

export function buildDiscoverParams(f: DiscoverFilters, type: MediaType, today = new Date()): Record<string, string> {
    const isMovie = type === "film";
    const dateField = isMovie ? "primary_release_date" : "first_air_date";
    const params: Record<string, string> = {
        sort_by: SORT[f.sortBy ?? "popularity"][isMovie ? 0 : 1],
        page: String(f.page ?? 1),
    };
    if (f.genreIds?.length) params.with_genres = f.genreIds.join(",");
    if (f.ratingMin) params["vote_average.gte"] = String(f.ratingMin);
    if (isMovie && f.runtimeMin) params["with_runtime.gte"] = String(f.runtimeMin);
    if (isMovie && f.runtimeMax) params["with_runtime.lte"] = String(f.runtimeMax);
    // Ters girilen aralık (2020–2010) boş sonuç yerine düzeltilmiş aralık verir.
    const [from, to] =
        f.yearFrom && f.yearTo && f.yearFrom > f.yearTo ? [f.yearTo, f.yearFrom] : [f.yearFrom, f.yearTo];
    if (from) params[`${dateField}.gte`] = `${from}-01-01`;
    if (to) params[`${dateField}.lte`] = `${to}-12-31`;
    // "En yeni" yıllar sonrasının duyurularını değil, çıkmış olanları gösterir.
    if (f.sortBy === "release_date") {
        const now = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
        const key = `${dateField}.lte`;
        if (!params[key] || params[key] > now) params[key] = now;
    }
    if (f.language && f.language !== "all") params.with_original_language = f.language;
    // Tek oyla 10 alan yapımlar puan sıralamasını doldurmasın.
    if (f.ratingMin || f.sortBy === "rating") params["vote_count.gte"] = f.sortBy === "rating" ? "300" : "50";
    else if (f.sortBy === "release_date") params["vote_count.gte"] = "5";
    return params;
}

export async function discover(filters: DiscoverFilters, type: MediaType) {
    const data = await tmdbFetch<ListResponse<AnyResult>>(`/discover/${path(type)}`, buildDiscoverParams(filters, type));
    return {
        results: data.results ?? [],
        // TMDB 500. sayfadan sonrasını vermiyor.
        totalPages: Math.min(data.total_pages ?? 1, 500),
        totalResults: data.total_results ?? 0,
    };
}

// ==========================================
// Nerede izlenir (Türkiye)
// ==========================================
export interface TMDBWatchProvider {
    provider_id: number;
    provider_name: string;
    logo_path: string | null;
    display_priority: number;
}

export interface TMDBWatchProviders {
    flatrate?: TMDBWatchProvider[];
    rent?: TMDBWatchProvider[];
    buy?: TMDBWatchProvider[];
    link?: string;
}

export async function getWatchProviders(id: string, type: MediaType): Promise<TMDBWatchProviders | null> {
    const data = await tmdbFetch<{ results?: Record<string, TMDBWatchProviders> }>(
        `/${path(type)}/${id}/watch/providers`
    );
    return data.results?.TR ?? null;
}
