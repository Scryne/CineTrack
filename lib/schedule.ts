import type { MediaType } from '@/types'
import { addDays, dayKey, parseDay, startOfDay } from './dates'
import { pool } from './pool'
import { isOver } from './progress'
import { getMovieDates, getSeasonDetail, getSeriesSummary, getUpcomingMovies, TmdbError } from './tmdb'
import type { TMDBMovieResult, TMDBMovieSummary, TMDBSeasonDetail, TMDBSeriesSummary } from './tmdb'

/** Takvimde bir çıkış: takip edilen dizinin bölümü ya da listedeki film. */
export interface Release {
    day: string
    type: MediaType
    id: string
    title: string
    posterPath: string | null
    seasonNumber?: number
    episodeNumber?: number
    episodeTitle?: string
    /** Filmde: tarih Türkiye vizyonu mu, yoksa yalnız filmin ana (ilk) çıkış tarihi mi biliniyor? */
    local?: boolean
}

/** 2 sınırlı gösterim, 3 vizyon. Gala, dijital ve televizyon tarihi vizyon sayılmaz. */
const THEATRICAL = [2, 3]

/** Filmin takvimde duracağı gün: Türkiye vizyonu varsa o, yoksa ana tarih (ve bunun böyle olduğu). */
export function filmDay(movie: Pick<TMDBMovieSummary, 'release_date' | 'release_dates'>): { day: string; local: boolean } | null {
    const turkey = movie.release_dates?.results.find((r) => r.iso_3166_1 === 'TR')?.release_dates ?? []
    const days = turkey.filter((d) => THEATRICAL.includes(d.type) && parseDay(d.release_date)).map((d) => d.release_date.slice(0, 10)).sort()
    if (days.length) return { day: days[0], local: true }
    return parseDay(movie.release_date) ? { day: movie.release_date.slice(0, 10), local: false } : null
}

export function seriesReleases(series: TMDBSeriesSummary, seasons: TMDBSeasonDetail[]): Release[] {
    return seasons.flatMap((season) =>
        season.episodes.flatMap((e): Release[] =>
            parseDay(e.air_date)
                ? [
                      {
                          day: e.air_date!.slice(0, 10),
                          type: 'dizi',
                          id: String(series.id),
                          title: series.name,
                          posterPath: series.poster_path,
                          seasonNumber: e.season_number,
                          episodeNumber: e.episode_number,
                          episodeTitle: e.name,
                      },
                  ]
                : []
        )
    )
}

export function movieRelease(movie: TMDBMovieSummary): Release[] {
    const date = filmDay(movie)
    return date ? [{ ...date, type: 'film', id: String(movie.id), title: movie.title, posterPath: movie.poster_path }] : []
}

/** Takvim için hangi sezonların bölüm tarihleri gerekir: süren ve son yayınlanan. */
export function seasonsToLoad(series: TMDBSeriesSummary, today = new Date()): number[] {
    const last = series.last_episode_to_air
    const next = series.next_episode_to_air
    const recent = last && (parseDay(last.air_date) ?? new Date(0)) >= addDays(startOfDay(today), -60)
    const wanted = [next?.season_number, recent || (next && !isOver(series.status)) ? last?.season_number : undefined]
    return [...new Set(wanted.filter((n): n is number => n !== undefined && n > 0))]
}

/** Önce en son dokunulan bu kadar dizi yüklenir ve ekran açılır; gerisi arkadan gelir, hiçbiri düşmez. */
export const FIRST_BATCH = 24
const CONCURRENCY = 6
const BUSY_WAIT_MS = 15_000

/** Vekil uç dakikada 400 istek kabul eder. Çok büyük arşivde sınıra gelinirse beklenir, yapım listeden düşmez. */
async function patient<T>(run: () => Promise<T>): Promise<T> {
    for (let turn = 0; ; turn++) {
        try {
            return await run()
        } catch (error) {
            if (turn >= 5 || !(error instanceof TmdbError) || error.kind !== 'busy') throw error
            await new Promise((resolve) => setTimeout(resolve, BUSY_WAIT_MS))
        }
    }
}

export async function loadSeriesDetails(ids: string[]) {
    const { results, failed } = await pool(ids, CONCURRENCY, (id) => patient(() => getSeriesSummary(id)))
    return { series: results.filter((s): s is TMDBSeriesSummary => s !== null), failed }
}

export async function loadReleases(series: TMDBSeriesSummary[], filmIds: string[]) {
    const wanted = series.flatMap((s) => seasonsToLoad(s).map((n) => ({ s, n })))
    const seasons = await pool(wanted, CONCURRENCY, async ({ s, n }) =>
        seriesReleases(s, [await patient(() => getSeasonDetail(String(s.id), n))])
    )
    const films = await pool(filmIds, CONCURRENCY, async (id) =>
        movieRelease(await patient(() => getMovieDates(id)))
    )
    const releases = [...seasons.results, ...films.results]
        .flatMap((r) => r ?? [])
        .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.title.localeCompare(b.title, 'tr')))
    return { releases, failed: seasons.failed + films.failed }
}

/** Vizyona girecekler. TMDB listesi ana tarihi verir; gün, filmin kendi Türkiye kaydından alınır. */
export async function loadUpcomingFilms(today = new Date()): Promise<(TMDBMovieResult & { day: string; local: boolean })[]> {
    const films = await getUpcomingMovies()
    const { results } = await pool(films, CONCURRENCY, (f) => getMovieDates(String(f.id)))
    const now = dayKey(today)
    return films
        .flatMap((f, i) => {
            const date = filmDay(results[i] ?? f)
            return date && date.day > now ? [{ ...f, ...date }] : []
        })
        .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0))
}

export function groupByDay<T extends { day: string }>(items: T[]): Map<string, T[]> {
    const map = new Map<string, T[]>()
    for (const item of items) map.set(item.day, [...(map.get(item.day) ?? []), item])
    return map
}

export const releasesBetween = (releases: Release[], from: Date, to: Date) => {
    const [a, b] = [dayKey(from), dayKey(to)]
    return releases.filter((r) => r.day >= a && r.day <= b)
}

export const releaseLabel = (r: Release) =>
    r.type === 'film' ? 'Film' : `S${r.seasonNumber} B${r.episodeNumber}`
