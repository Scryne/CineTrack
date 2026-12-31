'use client'
import { useState } from 'react'
import { markEpisodes } from '@/lib/actions'
import type { Library } from '@/lib/library'
import { findNextEpisode } from '@/lib/nextEpisode'
import { celebrate } from '@/lib/celebrate'
import { useAsync } from './useAsync'
import type { TrackedSeries } from './useTracked'

/** Bir dizinin sıradaki bölümü ve onu işaretleme eylemi. */
export function useNextEpisode({ id, detail, progress }: TrackedSeries, lib: Library) {
    const [busy, setBusy] = useState(false)
    const watched = lib.episodesBySeries.get(id) ?? []
    const resume = lib.progress.find((p) => p.type === 'dizi' && p.tmdbId === id)
    const { data, previous, loading, error, reload } = useAsync(
        `sirada:${id}:${watched.length}:${resume?.season}-${resume?.episode}`,
        () => findNextEpisode(id, progress, watched, resume).then((episode) => ({ id, episode }))
    )
    const latest = data ?? previous
    // Başka diziye geçilince eskisinin bölümü bir an bile görünmesin.
    const episode = latest?.id === id ? latest.episode : null

    const mark = async () => {
        if (!episode) return
        setBusy(true)
        const finished = await markEpisodes(
            detail,
            [{ seasonNumber: episode.season_number, episodeNumber: episode.episode_number }],
            lib,
            `${detail.name}, ${episode.season_number}. sezon ${episode.episode_number}. bölüm izlendi`
        )
        setBusy(false)
        if (finished) void celebrate()
    }
    return { episode, loading, error, reload, busy, mark }
}
