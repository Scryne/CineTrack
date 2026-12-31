'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { ArrowUpRight, Check, ChevronDown, Play } from 'lucide-react'
import { airedOf, markEpisodes, unmarkEpisodes } from '@/lib/actions'
import { hash, MATERIALS, nextWindow } from '@/lib/city'
import { formatDate, formatMinutes, hasAired, parseDay, relativeDay, yearOf } from '@/lib/dates'
import { imagePath } from '@/lib/images'
import type { Library } from '@/lib/library'
import { episodeName, type SeriesProgress } from '@/lib/progress'
import { getSeasonDetail, type TMDBEpisode, type TMDBSeriesDetail } from '@/lib/tmdb'
import { celebrate } from '@/lib/celebrate'
import { useAsync } from '@/hooks/useAsync'
import { cn } from '@/lib/utils'
import { Button, ButtonLink } from '@/components/ui/Button'
import { ErrorState } from '@/components/ui/Feedback'
import { SeasonStrip } from './SeasonStrip'

/** Bundan uzun sezonlar kart yerine numaralı küçük pencerelerle açılır. */
const CARD_LIMIT = 40
/** Bundan yüksek binalarda uzaktaki katlar istenince görünür. */
const FLOOR_LIMIT = 10

type Pick = { season: number; episode: number }
const useSeason = (id: string, season: number | null) =>
    useAsync(season === null ? null : `kat:${id}:${season}`, () => getSeasonDetail(id, season!))

/** Dizinin binası, içi açık: her kat bir sezon, açık kattaki her pencere bir bölüm. */
export function Tower({ series, progress, lib }: { series: TMDBSeriesDetail; progress: SeriesProgress; lib: Library | null }) {
    const id = String(series.id)
    const resume = lib?.progress.find((p) => p.type === 'dizi' && p.tmdbId === id)
    const next = nextWindow(progress, resume)
    const seasons = useMemo(
        () => series.seasons.filter((s) => s.episode_count > 0).sort((a, b) => (b.season_number || -1) - (a.season_number || -1)),
        [series.seasons]
    )
    const last = progress.seasons.findLast((s) => s.aired > 0)?.seasonNumber ?? progress.seasons[0]?.seasonNumber ?? seasons[0]?.season_number ?? null
    const [opened, setOpened] = useState<number | null | undefined>(undefined)
    const [picked, setPicked] = useState<Pick | null>(null)
    const [all, setAll] = useState(false)
    const [busy, setBusy] = useState<string | null>(null)

    const open = opened === undefined ? (next?.season ?? last) : opened
    const floor = useSeason(id, open)
    const target = picked?.season ?? next?.season ?? null
    const room = useSeason(id, target)
    const nextEpisode = room.data && !picked && next ? room.data.episodes[next.index] : undefined
    const episode = picked ? room.data?.episodes.find((e) => e.episode_number === picked.episode) : nextEpisode

    const seen = useMemo(() => new Set((lib?.episodesBySeries.get(id) ?? []).map((e) => `${e.seasonNumber}-${e.episodeNumber}`)), [lib, id])
    const isSeen = (e: TMDBEpisode) => seen.has(`${e.season_number}-${e.episode_number}`)
    const run = async (key: string, action: () => Promise<unknown>) => {
        setBusy(key)
        await action()
        setBusy(null)
    }
    const toggle = (e: TMDBEpisode) => lib && run(`b${e.id}`, async () => {
        const ref = [{ seasonNumber: e.season_number, episodeNumber: e.episode_number }]
        const name = `${e.season_number}. sezon ${e.episode_number}. bölüm`
        if (isSeen(e)) return void (await unmarkEpisodes(id, ref, lib, `${name} izlenmedi olarak işaretlendi`))
        const left = floor.data?.season_number === e.season_number ? airedOf(floor.data).filter((a) => !seen.has(`${a.seasonNumber}-${a.episodeNumber}`)).length : 0
        const finished = await markEpisodes(series, ref, lib, `${name} izlendi`)
        if (finished || (finished !== null && left === 1)) void celebrate()
    })

    const at = seasons.findIndex((s) => s.season_number === open)
    const from = Math.max(0, Math.min(at - 4, seasons.length - FLOOR_LIMIT))
    const shown = all || seasons.length <= FLOOR_LIMIT + 2 ? seasons : seasons.slice(from, from + FLOOR_LIMIT)
    // Üstte gizli kat varsa düğme çatının altında durur; görünen ilk kat son sezon sanılmasın.
    const more = shown.length < seasons.length && (
        <div className="p-3"><Button onClick={() => setAll(true)}>Bütün sezonları göster ({seasons.length})</Button></div>
    )
    const building = progress.seasons.some((s) => s.aired < s.total)

    return (
        <section aria-labelledby="bolumler" className="kule-alan">
            <div className="kule-ust">
                <h2 id="bolumler" className="text-title">Sezonlar ve bölümler</h2>
                <p className="mt-1 text-ink-soft">
                    {progress.finished
                        ? 'Diziyi tamamladın, bütün pencereler yanıyor.'
                        : progress.caughtUp
                          ? 'Yayınlanan her bölümü izledin.'
                          : progress.watched > 0
                            ? <><b className="font-bold tabular-nums text-ink">{progress.watched.toLocaleString('tr-TR')}</b> bölüm izledin, <b className="font-bold tabular-nums text-ink">{progress.remaining.toLocaleString('tr-TR')}</b> bölüm kaldı.</>
                            : `${progress.aired.toLocaleString('tr-TR')} bölüm yayınlandı. Her kat bir sezon, her pencere bir bölüm.`}
                </p>
            </div>

            <EpisodePanel
                key={episode?.id ?? 'yok'}
                episode={episode}
                loading={target !== null && room.loading}
                error={room.error}
                retry={room.reload}
                upcoming={series.next_episode_to_air}
                isNext={Boolean(episode && !picked)}
                seen={episode ? isSeen(episode) : false}
                started={Boolean(resume && episode && resume.season === episode.season_number && resume.episode === episode.episode_number)}
                busy={busy !== null || !lib}
                marking={episode ? busy === `b${episode.id}` : false}
                onToggle={() => episode && void toggle(episode)}
                onBack={picked && next ? () => setPicked(null) : undefined}
                seriesId={id}
            />

            <div className={cn('kule', `mat-${hash(id, 1) % MATERIALS}`)}>
                <div aria-hidden className={cn('kule-cati', building && 'kule-insaat')} />
                {from > 0 && more}
                <ol className="kule-katlar">
                    {shown.map((s) => {
                        const n = s.season_number
                        const p = progress.seasons.find((x) => x.seasonNumber === n)
                        const active = n === open
                        const special = n === 0
                        const left = p ? p.aired - p.watched : 0
                        return (
                            <li key={s.id} className={cn('kat', active && 'kat-acik', special && 'kat-bodrum')}>
                                <div className="kat-bas">
                                    <button type="button" aria-expanded={active} onClick={() => setOpened(active ? null : n)} className="kat-dugme">
                                        <ChevronDown size={18} aria-hidden className={cn('shrink-0 transition-transform duration-200', active && 'rotate-180')} />
                                        <span className="font-bold">{special ? s.name || 'Özel bölümler' : `${n}. sezon`}</span>
                                        {!special && s.name !== `${n}. Sezon` && s.name !== `Sezon ${n}` && <span className="truncate font-medium opacity-80 max-sm:hidden">{s.name}</span>}
                                        <span className="ml-auto shrink-0 text-sm tabular-nums">
                                            {[p && p.watched > 0 ? `${p.watched} / ${p.total}` : `${s.episode_count} bölüm`, yearOf(s.air_date)].filter(Boolean).join(' · ')}
                                        </span>
                                    </button>
                                    <Link href={`/dizi/${id}/sezon/${n}`} aria-label={`${special ? 'Özel bölümler' : `${n}. sezon`} sayfası, özetlerle`} title="Sezon sayfası" className="kat-bag"><ArrowUpRight size={18} aria-hidden /></Link>
                                </div>
                                {!active && p && <SeasonStrip season={p} className="kat-serit px-3 pb-3.5" />}
                                {active && (
                                    floor.error ? <ErrorState error={floor.error} onRetry={floor.reload} className="m-3" />
                                    : !floor.data ? <div aria-hidden className="pencereler">{Array.from({ length: Math.min(8, s.episode_count) }, (_, i) => <span key={i} className="skeleton aspect-[4/3]" />)}</div>
                                    : (
                                        <>
                                            <ul className={cn('pencereler', floor.data.episodes.length > CARD_LIMIT && 'pencereler-sik')}>
                                                {floor.data.episodes.map((e, i) => (
                                                    <Window
                                                        key={e.id}
                                                        episode={e}
                                                        seen={isSeen(e)}
                                                        next={next?.season === n && next.index === i}
                                                        selected={episode?.id === e.id}
                                                        dense={floor.data!.episodes.length > CARD_LIMIT}
                                                        onPick={() => setPicked({ season: n, episode: e.episode_number })}
                                                    />
                                                ))}
                                            </ul>
                                            {floor.data.episodes.length === 0 && <p className="px-3 pb-3">Bu sezonun bölümleri henüz duyurulmadı.</p>}
                                            <div className="flex flex-wrap gap-2 px-3 pb-4">
                                                {(p ? left > 0 : airedOf(floor.data).some((a) => !seen.has(`0-${a.episodeNumber}`))) && (
                                                    <Button icon={Check} busy={busy === `s${n}`} disabled={!lib || busy !== null} onClick={() => lib && run(`s${n}`, async () => {
                                                        const finished = await markEpisodes(series, airedOf(floor.data!), lib, `${special ? 'Özel bölümler' : `${n}. sezon`} izlendi`)
                                                        if (finished !== null) void celebrate()
                                                    })}>
                                                        {special ? 'Hepsini izledim' : 'Sezonu izledim'}
                                                    </Button>
                                                )}
                                                {floor.data.episodes.some(isSeen) && (
                                                    <Button variant="secondary" disabled={!lib || busy !== null} onClick={() => lib && run(`k${n}`, () =>
                                                        unmarkEpisodes(id, floor.data!.episodes.filter(isSeen).map((e) => ({ seasonNumber: n, episodeNumber: e.episode_number })), lib, `${special ? 'Özel bölümler' : `${n}. sezon`} izlenmedi olarak işaretlendi`)
                                                    )}>
                                                        {special ? 'Hiçbirini izlemedim' : 'Sezonu izlemedim'}
                                                    </Button>
                                                )}
                                            </div>
                                        </>
                                    )
                                )}
                            </li>
                        )
                    })}
                </ol>
                {from === 0 && more}
                <div aria-hidden className="kule-giris"><span className="kule-kapi" /></div>
            </div>
        </section>
    )
}

function Window({ episode: e, seen, next, selected, dense, onPick }: { episode: TMDBEpisode; seen: boolean; next: boolean; selected: boolean; dense: boolean; onPick: () => void }) {
    const aired = hasAired(e.air_date)
    const day = parseDay(e.air_date)
    const src = seen && !dense ? imagePath(e.still_path) : null
    const state = seen ? 'izledin' : aired ? (next ? 'sıradaki bölüm' : 'izlemedin') : 'yayınlanmadı'
    return (
        <li>
            <button
                type="button"
                aria-pressed={selected}
                aria-label={`${e.episode_number}. bölüm, ${episodeName(e.name) || 'adı belli değil'}, ${state}`}
                title={dense ? `${e.episode_number}. bölüm: ${e.name}` : undefined}
                onClick={onPick}
                className={cn('pencere', seen ? 'pencere-acik' : aired ? 'pencere-kapali' : 'pencere-insaat', next && 'pencere-sirada')}
            >
                {dense ? e.episode_number : (
                    <>
                        <span className="pencere-cam">
                            {src ? <Image src={src} alt="" fill sizes="200px" className="object-cover" /> : <span className="pencere-no">{e.episode_number}</span>}
                            {next && <span className="pencere-etiket">Sırada</span>}
                        </span>
                        <span className="pencere-ad">
                            <b className="tabular-nums">{e.episode_number}.</b> {episodeName(e.name) || 'Bölüm'}
                            <span className="block truncate text-xs font-medium text-ink-mute">{day ? (aired ? formatDate(e.air_date) : relativeDay(day)) : 'Tarihi belli değil'}</span>
                        </span>
                    </>
                )}
            </button>
        </li>
    )
}

function EpisodePanel({ episode: e, loading, error, retry, upcoming, isNext, seen, started, busy, marking, onToggle, onBack, seriesId }: {
    episode?: TMDBEpisode
    loading: boolean
    error: unknown
    retry: () => void
    upcoming: TMDBSeriesDetail['next_episode_to_air']
    isNext: boolean
    seen: boolean
    started: boolean
    busy: boolean
    marking: boolean
    onToggle: () => void
    onBack?: () => void
    seriesId: string
}) {
    const [spoiler, setSpoiler] = useState(false)
    const day = parseDay(upcoming?.air_date)
    const aired = e ? hasAired(e.air_date) : false
    if (!e && !loading && !error && !(upcoming && day)) return null
    return (
        <aside aria-label="Seçili bölüm" className="kule-panel panel">
            <div className="panel-metin">
                {e ? (
                    <>
                        <p className="edge">{isNext ? (started ? 'Yarım kaldı' : 'Sıradaki bölüm') : seen ? 'İzledin' : aired ? 'İzlemedin' : 'Henüz yayınlanmadı'}</p>
                        <p className="font-bold tabular-nums text-mark">{e.season_number || 'Özel'}{e.season_number ? '. sezon' : ','} {e.episode_number}. bölüm</p>
                        <h3 className="line-clamp-2 text-title">{episodeName(e.name) || 'Adı belli değil'}</h3>
                        <p className="edge mt-1">{[e.air_date && formatDate(e.air_date), formatMinutes(e.runtime)].filter(Boolean).join(' · ')}</p>
                        {e.overview && (seen || spoiler
                            ? <p className="mt-2 max-h-40 overflow-y-auto text-[0.9375rem] text-ink-soft max-lg:hidden">{e.overview}</p>
                            : <button type="button" onClick={() => setSpoiler(true)} className="min-h-11 text-sm font-semibold underline underline-offset-4 max-lg:hidden">Bölümün özetini göster</button>)}
                        <div className="panel-eylem">
                            {(aired || seen) && <Button variant={seen ? 'secondary' : 'primary'} icon={seen ? undefined : Check} busy={marking} disabled={busy} onClick={onToggle}>{seen ? 'İzlemedim' : 'İzledim'}</Button>}
                            {aired && <ButtonLink icon={Play} href={`/izle/dizi/${seriesId}/${e.season_number}/${e.episode_number}`}>{started ? 'Devam et' : 'İzle'}</ButtonLink>}
                        </div>
                        {onBack && <button type="button" onClick={onBack} className="-mb-2 mt-1 min-h-11 text-sm font-semibold underline underline-offset-4">Sıradaki bölüme dön</button>}
                    </>
                ) : error ? (
                    <p className="text-warn">Bölüm bilgisi gelmedi. <button type="button" onClick={retry} className="min-h-11 font-semibold underline underline-offset-4">Yeniden dene</button></p>
                ) : loading ? (
                    <div aria-hidden><span className="skeleton block h-4 w-28" /><span className="skeleton mt-2 block h-6 w-48" /><span className="skeleton mt-4 block h-11" /></div>
                ) : upcoming && day ? (
                    <>
                        <p className="edge">Yeni bölüm</p>
                        <p className="text-title">{upcoming.season_number}. sezon {upcoming.episode_number}. bölüm {relativeDay(day)} çıkıyor</p>
                        <p className="edge mt-1">{formatDate(upcoming.air_date)}</p>
                    </>
                ) : null}
            </div>
        </aside>
    )
}
