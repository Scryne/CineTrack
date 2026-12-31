'use client'
import Link from 'next/link'
import { useState } from 'react'
import { Check, CheckCheck, ChevronLeft, ChevronRight, Play, RotateCcw } from 'lucide-react'
import { airedOf, markEpisodes, unmarkEpisodes } from '@/lib/actions'
import { formatDate, formatMinutes, hasAired, parseDay, relativeDay, yearOf } from '@/lib/dates'
import { getSeasonDetail, getSeriesDetail, type TMDBEpisode } from '@/lib/tmdb'
import { useAsync } from '@/hooks/useAsync'
import { useLibrary } from '@/hooks/useLibrary'
import { cn } from '@/lib/utils'
import { Sky } from '@/components/city/Sky'
import { Switch } from '@/components/ui/Tabs'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { DetailFallback } from '@/components/media/Detail'
import { Poster, Still } from '@/components/media/Poster'
import { formatScore } from '@/components/media/Marks'
import { celebrate } from '@/lib/celebrate'
import { SeasonStrip } from './SeasonStrip'

export function SeasonDetail({ id, number }: { id: string; number: number }) {
    const { data, error, reload } = useAsync(`sezon:${id}:${number}`, async () => {
        const [series, season] = await Promise.all([getSeriesDetail(id), getSeasonDetail(id, number)])
        return { series, season }
    })
    const { data: lib } = useLibrary()
    const [busy, setBusy] = useState<string | null>(null)
    const [resetting, setResetting] = useState(false)
    const [scenes, setScenes] = useState(false)
    if (!data) return <DetailFallback error={error} onRetry={reload} />

    const { series, season } = data
    const seen = new Set((lib?.episodesBySeries.get(id) ?? []).filter((e) => e.seasonNumber === number).map((e) => e.episodeNumber))
    const aired = airedOf(season)
    const watched = season.episodes.filter((e) => seen.has(e.episode_number)).length
    const left = aired.filter((e) => !seen.has(e.episodeNumber))
    const order = series.seasons.map((s) => s.season_number).sort((a, b) => a - b)
    const at = order.indexOf(number)
    const run = async (key: string, action: () => Promise<unknown>) => {
        setBusy(key)
        const finished = await action()
        setBusy(null)
        return finished
    }

    const toggle = (e: TMDBEpisode) => {
        if (!lib) return
        const ref = [{ seasonNumber: number, episodeNumber: e.episode_number }]
        const label = `${number}. sezon ${e.episode_number}. bölüm`
        return run(String(e.id), async () => {
            if (seen.has(e.episode_number)) return void (await unmarkEpisodes(id, ref, lib, `${label} izlenmedi olarak işaretlendi`))
            const finished = await markEpisodes(series, ref, lib, `${label} izlendi`)
            if (finished || (finished !== null && left.length === 1 && left[0].episodeNumber === e.episode_number)) void celebrate()
        })
    }

    return (
        <>
        <div className="kunye">
            <Sky />
            <div className="page">
            <Link href={`/dizi/${id}`} className="-ml-1 inline-flex min-h-11 items-center gap-1 font-semibold hover:underline">
                <ChevronLeft size={18} aria-hidden /> {series.name}
            </Link>
            <div className="mt-2 flex gap-5 sm:gap-8">
                <Poster path={season.poster_path ?? series.poster_path} title={season.name} sizes="160px" priority className="w-24 shrink-0 self-start sm:w-40" />
                <div className="min-w-0 flex-1">
                    <h1 className="display">{season.name}</h1>
                    <p className="mt-2 tabular-nums">
                        {[`${season.episodes.length} bölüm`, yearOf(season.air_date), watched > 0 && `${watched} izlendi`].filter(Boolean).join(' · ')}
                    </p>
                    <SeasonStrip season={{ total: season.episodes.length, aired: Math.max(aired.length, watched), watched, marks: season.episodes.map((e) => (seen.has(e.episode_number) ? 'seen' : hasAired(e.air_date) ? 'open' : 'unaired')) }} className="mt-3 max-w-xl" />
                    <div className="mt-5 flex flex-wrap gap-2">
                        <Button
                            variant="primary"
                            icon={CheckCheck}
                            busy={busy === 'all'}
                            disabled={!lib || busy !== null || left.length === 0}
                            onClick={() => lib && run('all', async () => {
                                const finished = await markEpisodes(series, aired, lib, `${season.name}: ${left.length} bölüm izlendi`)
                                if (finished !== null) void celebrate()
                            })}
                        >
                            {left.length === 0 && aired.length > 0 ? 'Yayınlananların hepsi izlendi' : 'Sezonu izledim'}
                        </Button>
                        {watched > 0 && <Button icon={RotateCcw} disabled={busy !== null} onClick={() => setResetting(true)}>Sezonu izlemedim</Button>}
                    </div>
                    {season.overview && <p className="mt-5 hidden max-w-prose sm:block">{season.overview}</p>}
                </div>
            </div>
            {season.overview && <p className="mt-5 sm:hidden">{season.overview}</p>}
            </div>
        </div>
        <div className="page pt-8">
            {season.episodes.some((e) => e.still_path && !seen.has(e.episode_number)) && (
                <div className="mb-3 flex items-center justify-between gap-4">
                    <p className="text-[0.9375rem] text-ink-soft">İzlemediğin bölümlerin sahnesi, sürprizi bozmasın diye kapalı.</p>
                    <label className="flex shrink-0 items-center gap-2 font-semibold">Sahneleri göster <Switch label="İzlemediğim bölümlerin sahnelerini göster" checked={scenes} onChange={setScenes} /></label>
                </div>
            )}

            {season.episodes.length === 0 ? (
                <p className="mt-10 text-ink-soft">Bu sezonun bölümleri henüz duyurulmadı.</p>
            ) : (
                <ol className="flex flex-col gap-3">
                    {season.episodes.map((e) => (
                        <EpisodeRow key={e.id} scene={scenes || seen.has(e.episode_number)} episode={e} seriesId={id} seen={seen.has(e.episode_number)} busy={busy !== null || !lib} onToggle={() => toggle(e)} />
                    ))}
                </ol>
            )}

            <nav aria-label="Sezonlar" className="mt-8 flex justify-between gap-3">
                {at > 0 ? <ButtonLink icon={ChevronLeft} href={`/dizi/${id}/sezon/${order[at - 1]}`}>Önceki sezon</ButtonLink> : <span />}
                {at >= 0 && at < order.length - 1 && <ButtonLink icon={ChevronRight} href={`/dizi/${id}/sezon/${order[at + 1]}`}>Sonraki sezon</ButtonLink>}
            </nav>

            {resetting && lib && (
                <Dialog
                    title="Sezon izlenmedi mi?"
                    description={`${season.name} için ${watched} bölümün izlendi işareti kalkar.`}
                    onClose={() => setResetting(false)}
                    footer={
                        <>
                            <Button variant="quiet" onClick={() => setResetting(false)}>Vazgeç</Button>
                            <Button
                                variant="primary"
                                onClick={() => {
                                    setResetting(false)
                                    void run('reset', () => unmarkEpisodes(id, [...seen].map((n) => ({ seasonNumber: number, episodeNumber: n })), lib, `${season.name} izlenmedi olarak işaretlendi`))
                                }}
                            >
                                Sezonu izlemedim
                            </Button>
                        </>
                    }
                />
            )}
        </div>
        </>
    )
}

function EpisodeRow({ episode: e, seriesId, scene, seen, busy, onToggle }: { episode: TMDBEpisode; scene: boolean; seriesId: string; seen: boolean; busy: boolean; onToggle: () => void }) {
    const [open, setOpen] = useState(false)
    const aired = hasAired(e.air_date)
    const date = parseDay(e.air_date)
    const long = e.overview.length > 140
    return (
        <li className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-4 gap-y-3 rounded-panel bg-sheet p-3 shadow-print sm:p-4 sm:grid-cols-[11rem_minmax(0,1fr)_auto] sm:gap-x-6">
            {scene && aired ? (
                <Still path={e.still_path} title={`Bölüm ${e.episode_number}`} sizes="180px" className={cn('self-start', seen && 'sahne-izlendi')} />
            ) : (
                <span aria-hidden className={cn('sahne-kapali', aired ? 'pencere-kapali' : 'pencere-insaat')}><span className="pencere-cam"><span className="pencere-no">{e.episode_number}</span></span></span>
            )}
            <div className="min-w-0">
                <h2 className="text-[1.0625rem] leading-snug">
                    <span className="tabular-nums text-ink-mute">{e.episode_number}</span> {e.name}
                </h2>
                <p className="edge mt-1">
                    {[
                        date ? (aired ? formatDate(e.air_date) : `${relativeDay(date)} çıkıyor, ${formatDate(e.air_date)}`) : 'Tarihi belli değil',
                        formatMinutes(e.runtime),
                        e.vote_average > 0 && `TMDB ${formatScore(e.vote_average)}`,
                    ].filter(Boolean).join(' · ')}
                </p>
                {e.overview && (
                    <div className="mt-2 hidden sm:block"><Overview text={e.overview} long={long} open={open} onToggle={() => setOpen(!open)} /></div>
                )}
            </div>
            {e.overview && <div className="col-span-2 sm:hidden"><Overview text={e.overview} long={long} open={open} onToggle={() => setOpen(!open)} /></div>}
            <div className="col-span-2 flex items-center gap-2 sm:col-span-1 sm:flex-col sm:items-stretch">
                {(aired || seen) && (
                    <Button size="sm" variant={seen ? 'marked' : 'secondary'} icon={Check} aria-pressed={seen} aria-label={`Bölüm ${e.episode_number}: ${seen ? 'izledin, işareti kaldır' : 'izledim'}`} disabled={busy} onClick={onToggle}>
                        {seen ? 'İzledin' : 'İzledim'}
                    </Button>
                )}
                {aired && <ButtonLink size="sm" variant="quiet" icon={Play} href={`/izle/dizi/${seriesId}/${e.season_number}/${e.episode_number}`} aria-label={`Bölüm ${e.episode_number}: izle`}>İzle</ButtonLink>}
            </div>
        </li>
    )
}

function Overview({ text, long, open, onToggle }: { text: string; long: boolean; open: boolean; onToggle: () => void }) {
    return (
        <>
            <p className={cn('max-w-prose text-[0.9375rem] text-ink-soft', long && !open && 'line-clamp-2')}>{text}</p>
            {long && (
                <button type="button" aria-expanded={open} onClick={onToggle} className="min-h-11 text-sm font-semibold underline underline-offset-4">
                    {open ? 'Özeti kısalt' : 'Özetin tamamı'}
                </button>
            )}
        </>
    )
}
