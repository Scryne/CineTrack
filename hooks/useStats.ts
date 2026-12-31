'use client'
import type { Library } from '@/lib/library'
import { pool } from '@/lib/pool'
import { trackedSeriesIds } from '@/lib/library'
import { DEFAULT_EPISODE_MINUTES, type FilmInfo, type SeriesInfo } from '@/lib/stats'
import { getMovieDates, getSeriesSummary, type TMDBSeriesSummary } from '@/lib/tmdb'
import { useAsync } from './useAsync'

/** Süre ve tür için sorulan film sayısı; fazlası ortalamayla tamamlanır ve arayüz bunu söyler. */
const MAX_FILMS = 200

export const episodeMinutes = (s: TMDBSeriesSummary) =>
    s.episode_run_time?.[0] || s.last_episode_to_air?.runtime || DEFAULT_EPISODE_MINUTES

export interface MediaInfo { films: Map<string, FilmInfo>; series: Map<string, SeriesInfo> }

/** Süre ve tür hesabı için yapım bilgileri. Çok uzun arşivde son izlenenler örneklenir, gerisi ortalamayla tamamlanır. */
export function useMediaInfo(lib: Library | null) {
    const films = lib?.watched.filter((w) => w.type === 'film').slice(0, MAX_FILMS).map((w) => w.id) ?? []
    const series = lib
        ? trackedSeriesIds(lib).filter((id) => lib.episodesBySeries.has(id) || lib.watchedAt.has(`dizi:${id}`))
        : []
    const key = lib ? `bilgi:${[...films].sort().join(',')}|${[...series].sort().join(',')}` : null
    const query = useAsync(key, async (): Promise<MediaInfo> => {
        const [f, s] = await Promise.all([pool(films, 6, getMovieDates), pool(series, 6, getSeriesSummary)])
        return {
            films: new Map(films.flatMap((id, i) => {
                const d = f.results[i]
                return d ? [[id, { runtime: d.runtime, genres: d.genres ?? [] }] as const] : []
            })),
            series: new Map(series.flatMap((id, i) => {
                const d = s.results[i]
                return d ? [[id, { episodeMinutes: episodeMinutes(d), genres: d.genres ?? [] }] as const] : []
            })),
        }
    })
    return { info: query.data ?? query.previous, loading: query.loading && !query.previous }
}
