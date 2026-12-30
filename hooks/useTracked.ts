'use client'
import { useMemo } from 'react'
import { trackedSeriesIds, type Library } from '@/lib/library'
import { loadReleases, loadSeriesDetails, MAX_TRACKED_SERIES } from '@/lib/schedule'
import { seriesProgress, type SeriesProgress } from '@/lib/progress'
import type { TMDBSeriesDetail } from '@/lib/tmdb'
import { useAsync } from './useAsync'

export interface TrackedSeries {
    id: string
    detail: TMDBSeriesDetail
    progress: SeriesProgress
}

/** Takip edilen dizilerin künyesi ve ilerlemesi, en son dokunulan başta. */
export function useTracked(lib: Library | null) {
    const ids = useMemo(() => (lib ? trackedSeriesIds(lib) : []), [lib])
    // Sıra değişince değil, dizi eklenip çıkınca yeniden yüklenir.
    const key = lib ? `diziler:${[...ids].slice(0, MAX_TRACKED_SERIES).sort().join(',')}` : null
    const { data, previous, loading, error, reload } = useAsync(key, () => loadSeriesDetails(ids))
    const loaded = data ?? previous

    const series = useMemo((): TrackedSeries[] => {
        if (!loaded || !lib) return []
        const byId = new Map(loaded.series.map((s) => [String(s.id), s]))
        return ids.flatMap((id) => {
            const detail = byId.get(id)
            return detail ? [{ id, detail, progress: seriesProgress(detail, lib.episodesBySeries.get(id) ?? []) }] : []
        })
    }, [loaded, lib, ids])

    return {
        series,
        loading: loading && !loaded,
        error,
        failed: loaded?.failed ?? 0,
        hidden: Math.max(0, ids.length - MAX_TRACKED_SERIES),
        reload,
    }
}

/** Takip edilen dizilerin bölüm tarihleri ve listedeki filmlerin çıkışları. */
export function useReleases(lib: Library | null, series: TrackedSeries[], ready: boolean) {
    const filmIds = useMemo(
        () => (lib ? lib.watchlist.filter((i) => i.type === 'film').map((i) => i.id) : []),
        [lib]
    )
    const key =
        lib && ready ? `cikis:${series.map((s) => s.id).sort().join(',')}|${[...filmIds].sort().join(',')}` : null
    const { data, previous, loading, reload } = useAsync(key, () =>
        loadReleases(series.map((s) => s.detail), filmIds)
    )
    const loaded = data ?? previous
    return {
        releases: loaded?.releases ?? [],
        failed: loaded?.failed ?? 0,
        loading: !loaded && (loading || !ready),
        reload,
    }
}
