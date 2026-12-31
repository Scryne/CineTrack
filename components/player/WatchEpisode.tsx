'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState, type TouchEvent } from 'react'
import { Check, SkipBack, SkipForward } from 'lucide-react'
import type { MediaRef } from '@/types'
import { markEpisodes, toggleWatchlist, unmarkEpisodes } from '@/lib/actions'
import { formatDate, formatMinutes, hasAired } from '@/lib/dates'
import { mediaKey } from '@/lib/library'
import { isOver, neighbours, regularSeasons, type EpisodeRef } from '@/lib/progress'
import SOURCES, { getEpisodeEmbedUrl } from '@/lib/sources'
import { getSeasonDetail, getSeriesDetail, type TMDBSeasonDetail, type TMDBSeriesDetail } from '@/lib/tmdb'
import { useAsync } from '@/hooks/useAsync'
import { useLibrary } from '@/hooks/useLibrary'
import { cn } from '@/lib/utils'
import { Cast, DetailFallback } from '@/components/media/Detail'
import { RatingInput } from '@/components/media/RatingInput'
import { WatchedMark } from '@/components/media/Marks'
import { celebrate } from '@/lib/celebrate'
import { Button, IconButton } from '@/components/ui/Button'
import { ErrorState } from '@/components/ui/Feedback'
import { Controls } from './Controls'
import { Player } from './Player'
import { useSources } from './useSources'
import { useSubtitles } from './useSubtitles'
import { useWatchSession } from './useWatchSession'
import { ResumeNote, WatchActions, WatchBar, WatchShell } from './WatchParts'

const SWIPE = 80
const COUNTDOWN = 5
type Props = { id: string; season: number; episode: number }

export function WatchEpisode({ id, season, episode }: Props) {
    const { data, error, reload } = useAsync(`izle:${id}:${season}`, async () => {
        const [series, detail] = await Promise.all([getSeriesDetail(id), getSeasonDetail(id, season)])
        return { series, detail }
    })
    if (!data) return <WatchShell><DetailFallback error={error} onRetry={reload} /></WatchShell>
    return <Episode key={`${season}-${episode}`} id={id} season={season} episode={episode} series={data.series} detail={data.detail} />
}

const code = (e: EpisodeRef) => `${e.seasonNumber}. sezon ${e.episodeNumber}. bölüm`

function Episode({ id, season, episode, series, detail }: Props & { series: TMDBSeriesDetail; detail: TMDBSeasonDetail }) {
    const router = useRouter()
    const { data: lib } = useLibrary()
    const item: MediaRef = { id, type: 'dizi', title: series.name, posterPath: series.poster_path }
    const current = detail.episodes.find((e) => e.episode_number === episode)
    const { prev, next } = useMemo(() => neighbours(series, detail, season, episode), [series, detail, season, episode])
    const nextEpisode = next && detail.episodes.find((e) => next.seasonNumber === season && e.episode_number === next.episodeNumber)
    // Yayınlanmamış bölüme geçilmez.
    const canGoNext = next !== null && (!nextEpisode || hasAired(nextEpisode.air_date))
    const watched = lib?.episodesBySeries.get(id) ?? []
    const seen = watched.some((e) => e.seasonNumber === season && e.episodeNumber === episode)

    const sources = useSources()
    const subtitles = useSubtitles({ tmdbId: id, type: 'dizi', season, episode })
    const [loaded, setLoaded] = useState(false)
    const [countdown, setCountdown] = useState<number | null>(null)
    const [busy, setBusy] = useState(false)
    const onLoaded = useCallback(() => setLoaded(true), [])

    const go = useCallback((e: EpisodeRef) => router.push(`/izle/dizi/${id}/${e.seasonNumber}/${e.episodeNumber}`), [router, id])
    const mark = async () => {
        if (!lib || seen) return
        const finished = await markEpisodes(series, [{ seasonNumber: season, episodeNumber: episode }], lib, `${code({ seasonNumber: season, episodeNumber: episode })} izlendi`)
        if (finished) void celebrate()
    }
    const before = useWatchSession(
        {
            tmdbId: id,
            type: 'dizi',
            title: series.name,
            posterPath: series.poster_path,
            backdropPath: series.backdrop_path ?? undefined,
            season,
            episode,
            episodeTitle: current?.name ?? `Bölüm ${episode}`,
            totalEpisodes: series.number_of_episodes,
            watchedEpisodes: watched.length,
        },
        loaded && !sources.allFailed,
        mark
    )

    useEffect(() => {
        if (countdown === null || !next) return
        const timer = setTimeout(() => (countdown <= 1 ? go(next) : setCountdown(countdown - 1)), 1000)
        return () => clearTimeout(timer)
    }, [countdown, next, go])

    // Bitti iletisi yalnız o an açık kaynağın kendi adresinden kabul edilir; gömülü reklam betikleri bölüm atlatamaz.
    const sourceIndex = sources.index
    useEffect(() => {
        const origin = new URL(SOURCES[sourceIndex].getMovieUrl('1')).origin
        const onMessage = (e: MessageEvent) => {
            if (e.origin !== origin || !canGoNext) return
            const d = e.data as unknown
            const ended = d === 'ended' || (typeof d === 'object' && d !== null && ((d as { type?: unknown }).type === 'ended' || (d as { event?: unknown }).event === 'ended'))
            if (ended) setCountdown((c) => c ?? COUNTDOWN)
        }
        window.addEventListener('message', onMessage)
        return () => window.removeEventListener('message', onMessage)
    }, [sourceIndex, canGoNext])

    const touch = useRef<{ x: number; y: number } | null>(null)
    const onTouchStart = (e: TouchEvent) => {
        const el = e.target as HTMLElement
        touch.current = e.touches.length === 1 && !el.closest('.scroller, dialog, select') ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null
    }
    const onTouchEnd = (e: TouchEvent) => {
        const from = touch.current
        touch.current = null
        if (!from) return
        const dx = e.changedTouches[0].clientX - from.x
        // Dikey kaydırma bölüm değiştirmez.
        if (Math.abs(dx) < SWIPE || Math.abs(dx) < 2 * Math.abs(e.changedTouches[0].clientY - from.y)) return
        if (dx < 0 && next && canGoNext) go(next)
        if (dx > 0 && prev) go(prev)
    }
    const seriesDone = !next && isOver(series.status)

    return (
        <WatchShell onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
            <WatchBar back={`/dizi/${id}`} title={series.name} sub={`${season}. sezon ${episode}. bölüm${current ? ` ${current.name}` : ''}`}>
                <IconButton label={prev ? `Önceki bölüm, ${code(prev)}` : 'Önceki bölüm yok'} icon={SkipBack} disabled={!prev} onClick={() => prev && go(prev)} className="size-11" />
                <IconButton label={next && canGoNext ? `Sonraki bölüm, ${code(next)}` : 'Yayınlanmış sonraki bölüm yok'} icon={SkipForward} disabled={!canGoNext} onClick={() => next && go(next)} className="size-11" />
            </WatchBar>
            <div className="mx-auto max-w-page lg:px-8">
                <Player url={getEpisodeEmbedUrl(id, season, episode, sources.index)} title={`${series.name} S${season} B${episode}`} sources={sources} subtitles={subtitles} onLoaded={onLoaded} listed={lib?.inList.has(mediaKey('dizi', id)) ?? false} onList={() => lib && toggleWatchlist(item, lib)}>
                    {countdown !== null && next && (
                        <div role="status" className="absolute bottom-4 right-4 z-30 flex flex-wrap items-center gap-3 rounded-control bg-black/90 py-2 pl-4 pr-2">
                            <span className="tabular-nums">{code(next)}, {countdown} sn sonra</span>
                            <Button size="sm" variant="quiet" onClick={() => setCountdown(null)}>Vazgeç</Button>
                            <Button size="sm" variant="primary" onClick={() => go(next)}>Hemen geç</Button>
                        </div>
                    )}
                </Player>
            </div>
            <div className="page">
                <Controls sources={sources} subtitles={subtitles} />
                <div className="grid gap-x-12 gap-y-10 pt-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
                    <div>
                        <h1 className="text-2xl leading-tight tracking-tight">
                            <span className="block text-base font-bold tabular-nums text-mark">{season}. sezon {episode}. bölüm</span> {current?.name ?? 'Bölüm bilgisi yok'}
                        </h1>
                        <p className="edge mt-1.5">{[formatDate(current?.air_date), formatMinutes(current?.runtime)].filter(Boolean).join(' · ')}</p>
                        <ResumeNote seconds={before} />
                        <div className="mt-5 flex flex-wrap gap-2">
                            <Button
                                variant={seen ? 'marked' : 'primary'}
                                icon={Check}
                                aria-pressed={seen}
                                busy={busy}
                                disabled={!lib}
                                onClick={async () => {
                                    if (!lib) return
                                    setBusy(true)
                                    if (seen) await unmarkEpisodes(id, [{ seasonNumber: season, episodeNumber: episode }], lib, `${code({ seasonNumber: season, episodeNumber: episode })} izlenmedi olarak işaretlendi`)
                                    else await mark()
                                    setBusy(false)
                                }}
                            >
                                {seen ? 'Bölümü izledin' : 'Bölümü izledim'}
                            </Button>
                            {next && canGoNext && countdown === null && <Button icon={SkipForward} onClick={() => setCountdown(COUNTDOWN)}>Sonraki bölüm</Button>}
                            <WatchActions item={item} />
                        </div>
                        {!canGoNext && (
                            <p className="mt-5 font-semibold">{seriesDone ? 'Dizinin son bölümü. Nasıldı?' : next ? 'Sonraki bölüm henüz yayınlanmadı.' : 'Yayınlanmış son bölüm.'}</p>
                        )}
                        <div className="mt-4"><RatingInput item={item} label={seriesDone ? 'Diziyi puanla' : 'Dizi puanım'} /></div>
                        <p className="mt-6 max-w-prose text-ink-soft">{current?.overview || series.overview || 'Bu bölüm için henüz özet yok.'}</p>
                    </div>
                    <EpisodePicker id={id} series={series} initial={detail} season={season} episode={episode} watched={watched} />
                </div>
                <div className="mt-12"><Cast cast={series.credits?.cast} /></div>
            </div>
        </WatchShell>
    )
}

function EpisodePicker({ id, series, initial, season, episode, watched }: Props & { series: TMDBSeriesDetail; initial: TMDBSeasonDetail; watched: EpisodeRef[] }) {
    const [selected, setSelected] = useState(season)
    const { data, error, reload } = useAsync(selected === season ? null : `sezon-sec:${id}:${selected}`, () => getSeasonDetail(id, selected))
    const shown = selected === season ? initial : data
    const seasons = regularSeasons(series.seasons)
    return (
        <section aria-label="Bölümler">
            <label className="flex items-center gap-3">
                <span className="text-title font-semibold">Bölümler</span>
                <select className="field ml-auto w-auto" aria-label="Sezon seç" value={selected} onChange={(e) => setSelected(Number(e.target.value))}>
                    {(seasons.some((s) => s.season_number === season) ? seasons : [initial, ...seasons]).map((s) => <option key={s.season_number} value={s.season_number}>{s.name}</option>)}
                </select>
            </label>
            {error ? (
                <ErrorState error={error} onRetry={reload} className="mt-3" />
            ) : (
                <ol className="mt-3 max-h-[28rem] overflow-y-auto overscroll-contain rounded-panel bg-sheet px-2 shadow-print">
                    {!shown && Array.from({ length: 6 }, (_, i) => <li key={i} className="skeleton my-2 h-11" />)}
                    {shown?.episodes.map((e) => {
                        const here = selected === season && e.episode_number === episode
                        const aired = hasAired(e.air_date)
                        const seen = watched.some((w) => w.seasonNumber === selected && w.episodeNumber === e.episode_number)
                        const body = (
                            <>
                                <span className="w-7 shrink-0 text-right tabular-nums text-ink-mute">{e.episode_number}</span>
                                <span className={cn('min-w-0 flex-1 truncate', here && 'font-semibold')}>{e.name}</span>
                                {seen ? <WatchedMark className="size-6" /> : !aired && <span className="edge shrink-0">{formatDate(e.air_date) ?? 'Tarihi yok'}</span>}
                            </>
                        )
                        const cls = cn('flex min-h-12 items-center gap-3 px-2 -outline-offset-2', here ? 'bg-well' : aired && 'hover:bg-well')
                        return (
                            <li key={e.id} className="border-b border-line last:border-0">
                                {aired ? <Link href={`/izle/dizi/${id}/${selected}/${e.episode_number}`} aria-current={here ? 'true' : undefined} className={cls}>{body}</Link> : <span className={cn(cls, 'text-ink-mute')}>{body}</span>}
                            </li>
                        )
                    })}
                </ol>
            )}
        </section>
    )
}
