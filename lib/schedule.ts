import type { MediaType } from '@/types'
import { addDays, dayKey, parseDay, startOfDay } from './dates'
import { pool } from './pool'
import { isOver } from './progress'
import { getMovieDetail, getSeasonDetail, getSeriesDetail } from './tmdb'
import type { TMDBMovieDetail, TMDBSeasonDetail, TMDBSeriesDetail } from './tmdb'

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
}

export function seriesReleases(series: TMDBSeriesDetail, seasons: TMDBSeasonDetail[]): Release[] {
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

export function movieRelease(movie: TMDBMovieDetail): Release[] {
    return parseDay(movie.release_date)
        ? [{ day: movie.release_date.slice(0, 10), type: 'film', id: String(movie.id), title: movie.title, posterPath: movie.poster_path }]
        : []
}

/** Takvim için hangi sezonların bölüm tarihleri gerekir: süren ve son yayınlanan. */
export function seasonsToLoad(series: TMDBSeriesDetail, today = new Date()): number[] {
    const last = series.last_episode_to_air
    const next = series.next_episode_to_air
    const recent = last && (parseDay(last.air_date) ?? new Date(0)) >= addDays(startOfDay(today), -60)
    const wanted = [next?.season_number, recent || (next && !isOver(series.status)) ? last?.season_number : undefined]
    return [...new Set(wanted.filter((n): n is number => n !== undefined && n > 0))]
}

export const MAX_TRACKED_SERIES = 40
const MAX_TRACKED_FILMS = 40
const CONCURRENCY = 6

export async function loadSeriesDetails(ids: string[]) {
    const { results, failed } = await pool(ids.slice(0, MAX_TRACKED_SERIES), CONCURRENCY, (id) => getSeriesDetail(id))
    return { series: results.filter((s): s is TMDBSeriesDetail => s !== null), failed }
}

export async function loadReleases(series: TMDBSeriesDetail[], filmIds: string[]) {
    const wanted = series.flatMap((s) => seasonsToLoad(s).map((n) => ({ s, n })))
    const seasons = await pool(wanted, CONCURRENCY, async ({ s, n }) =>
        seriesReleases(s, [await getSeasonDetail(String(s.id), n)])
    )
    const films = await pool(filmIds.slice(0, MAX_TRACKED_FILMS), CONCURRENCY, async (id) =>
        movieRelease(await getMovieDetail(id))
    )
    const releases = [...seasons.results, ...films.results]
        .flatMap((r) => r ?? [])
        .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.title.localeCompare(b.title, 'tr')))
    return { releases, failed: seasons.failed + films.failed }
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
