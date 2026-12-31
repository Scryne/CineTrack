'use client'
import { useMemo } from 'react'
import { trackedSeriesIds, type Library } from '@/lib/library'
import { FIRST_BATCH, loadReleases, loadSeriesDetails } from '@/lib/schedule'
import { seriesProgress, type SeriesProgress } from '@/lib/progress'
import type { TMDBSeriesSummary } from '@/lib/tmdb'
import { useAsync } from './useAsync'

export interface TrackedSeries {
    id: string
    detail: TMDBSeriesSummary
    progress: SeriesProgress
}

const keyOf = (ids: string[]) => [...ids].sort().join(',')

/**
 * Takip edilen dizilerin künyesi ve ilerlemesi, en son dokunulan başta. İlk parti gelince ekran açılır; geri kalanı
 * arkadan yüklenir ve `pending` kaç dizinin yolda olduğunu söyler.
 */
export function useTracked(lib: Library | null) {
    const ids = useMemo(() => (lib ? trackedSeriesIds(lib) : []), [lib])
    // Sıra değişince değil, dizi eklenip çıkınca yeniden yüklenir.
    const first = useAsync(lib ? `diziler:${keyOf(ids.slice(0, FIRST_BATCH))}` : null, () => loadSeriesDetails(ids.slice(0, FIRST_BATCH)))
    const head = first.data ?? first.previous
    const more = ids.length > FIRST_BATCH
    const rest = useAsync(head && more ? `diziler+:${keyOf(ids)}` : null, () => loadSeriesDetails(ids.slice(FIRST_BATCH)))
    const tail = rest.data ?? rest.previous

    const series = useMemo((): TrackedSeries[] => {
        if (!head || !lib) return []
        const byId = new Map([...(tail?.series ?? []), ...head.series].map((s) => [String(s.id), s]))
        return ids.flatMap((id) => {
            const detail = byId.get(id)
            return detail ? [{ id, detail, progress: seriesProgress(detail, lib.episodesBySeries.get(id) ?? []) }] : []
        })
    }, [head, tail, lib, ids])

    return {
        series,
        loading: first.loading && !head,
        error: first.error,
        failed: (head?.failed ?? 0) + (more ? tail?.failed ?? 0 : 0),
        pending: more && !tail ? ids.length - FIRST_BATCH : 0,
        reload: () => {
            first.reload()
            if (more) rest.reload()
        },
    }
}

/** Takip edilen dizilerin bölüm tarihleri ve listedeki filmlerin çıkışları. */
export function useReleases(lib: Library | null, series: TrackedSeries[], ready: boolean) {
    const filmIds = useMemo(
        () => (lib ? lib.watchlist.filter((i) => i.type === 'film').map((i) => i.id) : []),
        [lib]
    )
    const key = lib && ready ? `cikis:${keyOf(series.map((s) => s.id))}|${keyOf(filmIds)}` : null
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
