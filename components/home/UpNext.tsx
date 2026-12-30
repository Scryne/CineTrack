'use client'
import Link from 'next/link'
import { useState } from 'react'
import { Check, Play } from 'lucide-react'
import { markEpisodes } from '@/lib/actions'
import type { WatchProgress } from '@/lib/db'
import { formatMinutes } from '@/lib/dates'
import type { Library } from '@/lib/library'
import { episodeName } from '@/lib/progress'
import { findNextEpisode } from '@/lib/nextEpisode'
import { useAsync } from '@/hooks/useAsync'
import type { TrackedSeries } from '@/hooks/useTracked'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Still } from '@/components/media/Poster'
import { SeasonStrip } from '@/components/series/SeasonStrip'

export const celebrate = async () => {
    const { default: confetti } = await import('canvas-confetti')
    void confetti({ particleCount: 90, spread: 75, origin: { y: 0.7 }, colors: ['#C42A17', '#14181B', '#F7F8F8'], disableForReducedMotion: true })
}

/** Sıradaki bölüm: tek dokunuşla işaretlenir, satır bir sonrakine geçer. */
export function UpNextItem({ item, lib }: { item: TrackedSeries; lib: Library }) {
    const { detail, progress, id } = item
    const [busy, setBusy] = useState(false)
    const watched = lib.episodesBySeries.get(id) ?? []
    const resume = lib.progress.find((p) => p.type === 'dizi' && p.tmdbId === id)
    const { data, previous, loading, error, reload } = useAsync(
        `sirada:${id}:${watched.length}:${resume?.season}-${resume?.episode}`,
        () => findNextEpisode(id, progress, watched, resume)
    )
    const episode = data === undefined ? previous : data
    if (!episode && !loading && !error) return null

    const season = episode && progress.seasons.find((s) => s.seasonNumber === episode.season_number)
    const mark = async () => {
        if (!episode) return
        setBusy(true)
        const finished = await markEpisodes(
            detail,
            [{ seasonNumber: episode.season_number, episodeNumber: episode.episode_number }],
            lib,
            `${detail.name} S${episode.season_number} B${episode.episode_number} izlendi`
        )
        setBusy(false)
        if (finished) void celebrate()
    }

    return (
        <li className="flex gap-4 border-t border-line py-4" aria-busy={loading || busy}>
            <Link href={`/dizi/${id}`} className="w-28 shrink-0 self-start sm:w-44" aria-label={detail.name}>
                <Still path={episode?.still_path ?? detail.backdrop_path} title={detail.name} sizes="180px" className="shadow-print" />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col">
                <h3 className="line-clamp-1 text-lg leading-snug">
                    <Link href={`/dizi/${id}`} className="hover:underline hover:underline-offset-4">
                        {detail.name}
                    </Link>
                </h3>
                {error ? (
                    <p className="text-sm text-warn">
                        Bölüm bilgisi gelmedi.{' '}
                        <button type="button" onClick={reload} className="min-h-10 font-semibold underline underline-offset-4">
                            Yeniden dene
                        </button>
                    </p>
                ) : episode ? (
                    <p className="line-clamp-2 text-ink-soft">
                        <span className="font-semibold tabular-nums text-ink">
                            S{episode.season_number} B{episode.episode_number}
                        </span>{' '}
                        {episodeName(episode.name)}
                    </p>
                ) : (
                    <span className="skeleton mt-1 h-5 w-40" />
                )}
                <p className="edge mt-1">
                    {[`${progress.remaining} bölüm kaldı`, formatMinutes(episode?.runtime)].filter(Boolean).join(' · ')}
                </p>
                {season && <SeasonStrip season={season} className="mt-2 max-w-sm" />}
                <div className="mt-3 flex flex-wrap gap-2">
                    <Button size="sm" variant="primary" icon={Check} busy={busy} disabled={!episode || loading} onClick={mark}>
                        İzledim
                    </Button>
                    {episode && (
                        <ButtonLink size="sm" variant="quiet" icon={Play} href={`/izle/dizi/${id}/${episode.season_number}/${episode.episode_number}`}>
                            İzle
                        </ButtonLink>
                    )}
                </div>
            </div>
        </li>
    )
}

/** Oynatıcıda yarım kalan film. */
export function ResumeFilm({ item }: { item: WatchProgress }) {
    const spent = formatMinutes((item.timeSpentSeconds ?? 0) / 60)
    return (
        <li className="flex gap-4 border-t border-line py-4">
            <Link href={`/film/${item.tmdbId}`} className="w-28 shrink-0 self-start sm:w-44" aria-label={item.title}>
                <Still path={item.backdropPath ?? item.posterPath} title={item.title} sizes="180px" className="shadow-print" />
            </Link>
            <div className="min-w-0 flex-1">
                <h3 className="line-clamp-1 text-lg leading-snug">
                    <Link href={`/film/${item.tmdbId}`} className="hover:underline hover:underline-offset-4">{item.title}</Link>
                </h3>
                <p className="edge mt-1">Film · {spent ? `${spent} izledin` : 'yeni açtın'}</p>
                <ButtonLink size="sm" icon={Play} href={`/izle/film/${item.tmdbId}`} className="mt-3">Devam et</ButtonLink>
            </div>
        </li>
    )
}
