'use client'
import { useMemo } from 'react'
import { seriesProgress } from '@/lib/progress'
import { loadSeriesDetails } from '@/lib/schedule'
import { getTrendingSeries } from '@/lib/tmdb'
import { useAsync } from '@/hooks/useAsync'
import type { TrackedSeries } from '@/hooks/useTracked'

/** Arşivi boş olana karanlık bir sokak: haftanın öne çıkan gerçek dizileri. Birinin ilk bölümü işaretlenince şehir başlar. */
export function useStarterCity(wanted: boolean): TrackedSeries[] {
    const { data } = useAsync(wanted ? 'ilk-sokak' : null, async () => {
        const trending = await getTrendingSeries()
        return (await loadSeriesDetails(trending.slice(0, 12).map((s) => String(s.id)))).series
    })
    return useMemo(
        () => (data ?? []).map((detail) => ({ id: String(detail.id), detail, progress: seriesProgress(detail, []) })).filter((s) => s.progress.aired > 0).slice(0, 9),
        [data]
    )
}
