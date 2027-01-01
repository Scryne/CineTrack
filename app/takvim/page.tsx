'use client'
import Link from 'next/link'
import { Suspense, useMemo, useState } from 'react'
import { BellRing, ChevronLeft, ChevronRight, Compass } from 'lucide-react'
import type { MediaRef } from '@/types'
import { addDays, dayKey, daysFromToday, formatDate, formatFull, formatMonth, formatWeekday, monthGrid, parseDay, relativeDay, startOfDay, startOfWeek } from '@/lib/dates'
import { diary, episodesLabel, findRef, mediaKey, type Library } from '@/lib/library'
import { groupByDay, loadUpcomingFilms, releaseLabel, releasesBetween, type Release } from '@/lib/schedule'
import { episodeName } from '@/lib/progress'
import { getAiringToday } from '@/lib/tmdb'
import { mediaHref, toCard } from '@/lib/cards'
import { useAsync } from '@/hooks/useAsync'
import { useLibrary } from '@/hooks/useLibrary'
import { oneOf, useQuery } from '@/hooks/useQuery'
import { useReleases, useTracked, type TrackedSeries } from '@/hooks/useTracked'
import { cn } from '@/lib/utils'
import { Poster } from '@/components/media/Poster'
import { WatchedMark } from '@/components/media/Marks'
import { PosterCard } from '@/components/media/PosterCard'
import { ReminderSettings } from '@/components/takvim/ReminderSettings'
import { Button, ButtonLink, IconButton } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { EmptyState, ErrorState, PageLoading, PartialNotice, PosterSkeletons } from '@/components/ui/Feedback'
import { PageHead } from '@/components/ui/PageHead'
import { Row, RowItem } from '@/components/ui/Row'
import { Tabs } from '@/components/ui/Tabs'

/** Türkiye vizyonu duyurulmamış filmin tarihi başka ülkenindir; bu gizlenmez. */
const MAIN_DATE = 'ana tarih, Türkiye tarihi belli değil'

const VIEWS = ['hafta', 'ay', 'yakinda'] as const

const isSeen = (lib: Library, r: Release) =>
    r.type === 'film'
        ? lib.watchedAt.has(mediaKey('film', r.id))
        : lib.episodesBySeries.get(r.id)?.some((e) => e.seasonNumber === r.seasonNumber && e.episodeNumber === r.episodeNumber) ?? false

function Calendar() {
    const { data: lib, error, reload } = useLibrary()
    const tracked = useTracked(lib)
    const { releases, failed, loading, reload: reloadReleases } = useReleases(lib, tracked.series, Boolean(lib) && !tracked.loading)
    const { params, update } = useQuery()
    const [settings, setSettings] = useState(false)
    const view = oneOf(params.get('gorunum'), VIEWS, 'hafta')
    if (error) return <div className="page py-10"><ErrorState error={error} onRetry={reload} /></div>
    if (!lib || tracked.loading || loading) return <PageLoading label="Takvim yükleniyor" />

    const today = startOfDay(new Date())
    const week = releasesBetween(releases, today, addDays(startOfWeek(today), 6))
    const title = week.length === 0 ? 'Bu hafta kalan günlerde yeni yayın yok.' : `Hafta bitmeden ${week.length} yeni yayın var.`
    return (
        <div className="page">
            <PageHead title={title} action={<Button icon={BellRing} onClick={() => setSettings(true)}>Hatırlatıcı</Button>}>
                Takip ettiğin dizilerin bölümleri ve listendeki filmlerin çıkışları.
            </PageHead>
            {tracked.error ? (
                <ErrorState error={tracked.error} onRetry={tracked.reload} />
            ) : (
                <>
                    {(failed > 0 || tracked.failed > 0) && (
                        <PartialNotice onRetry={() => { tracked.reload(); reloadReleases() }}>Bazı yapımların tarihi gelmedi; takvimde eksik olabilir.</PartialNotice>
                    )}
                    <Tabs
                        label="Takvim görünümü"
                        value={view}
                        onChange={(v) => update({ gorunum: v === 'hafta' ? null : v })}
                        items={[{ value: 'hafta', label: 'Bu hafta' }, { value: 'ay', label: 'Ay' }, { value: 'yakinda', label: 'Yakında' }]}
                    >
                        <div className="pt-6">
                            {view === 'hafta' && <Week lib={lib} releases={releases} />}
                            {view === 'ay' && <Month lib={lib} releases={releases} series={tracked.series} />}
                            {view === 'yakinda' && <Upcoming lib={lib} releases={releases} />}
                        </div>
                    </Tabs>
                </>
            )}
            {settings && <Dialog title="Hatırlatıcı" onClose={() => setSettings(false)}><ReminderSettings /></Dialog>}
        </div>
    )
}

function ReleaseRow({ lib, release: r, date }: { lib: Library; release: Release; date?: string }) {
    const seen = isSeen(lib, r)
    return (
        <Link href={r.type === 'dizi' ? `/dizi/${r.id}/sezon/${r.seasonNumber}` : `/film/${r.id}`} className="group flex items-center gap-4 rounded-control py-1.5 pr-2">
            <span className="relative w-12 shrink-0">
                <Poster path={r.posterPath} title={r.title} sizes="48px" />
                {seen && <WatchedMark className="absolute -bottom-1.5 -right-1.5 size-6" />}
            </span>
            <span className="min-w-0">
                <span className="line-clamp-1 font-semibold group-hover:underline group-hover:underline-offset-4">{r.title}</span>
                <span className="line-clamp-1 text-[0.9375rem] text-ink-soft">
                    {r.type === 'film' ? 'Film' : <><span className="font-semibold tabular-nums">{r.seasonNumber}. sezon {r.episodeNumber}. bölüm</span>{` ${episodeName(r.episodeTitle)}`}</>}
                </span>
                {(date || r.local === false) && <span className="edge">{[date, r.local === false && MAIN_DATE].filter(Boolean).join(' · ')}</span>}
            </span>
        </Link>
    )
}

function Week({ lib, releases }: { lib: Library; releases: Release[] }) {
    const start = startOfWeek(new Date())
    const days = Array.from({ length: 7 }, (_, i) => addDays(start, i))
    const byDay = groupByDay(releasesBetween(releases, start, days[6]))
    const airing = useAsync('bugun-yayinda', getAiringToday)
    return (
        <div className="flex flex-col gap-14">
            <ol className="hafta">
                {days.map((d) => {
                    const rows = byDay.get(dayKey(d)) ?? []
                    const offset = daysFromToday(d)
                    return (
                        <li key={dayKey(d)} aria-current={offset === 0 ? 'date' : undefined} className={cn('gun', rows.length > 0 && 'gun-dolu', offset < 0 && 'gun-gecti')}>
                            <h2 className="gun-ad">
                                <span className="block">{offset === 0 ? 'Bugün' : formatWeekday(d)}</span>
                                <span className="block text-sm font-medium">{formatDate(dayKey(d))?.replace(/ \d{4}$/, '')}</span>
                            </h2>
                            {rows.length ? (
                                <ul className="gun-ic">{rows.map((r) => <li key={`${r.type}${r.id}${releaseLabel(r)}`}><ReleaseRow lib={lib} release={r} /></li>)}</ul>
                            ) : (
                                <p className="gun-ic text-sm">Yayın yok</p>
                            )}
                        </li>
                    )
                })}
            </ol>
            {airing.error ? (
                <ErrorState error={airing.error} onRetry={airing.reload} />
            ) : (
                <Row title="Dünyada bugün yayında" note="Takip etmediklerin de dahil">
                    {airing.data ? (
                        airing.data.map((s) => <RowItem key={s.id}><PosterCard item={toCard(s, 'dizi')} sizes="180px" /></RowItem>)
                    ) : (
                        <li className="flex gap-4"><PosterSkeletons count={7} className="w-[8.5rem] sm:w-[10rem] lg:w-[11.25rem]" /></li>
                    )}
                </Row>
            )}
        </div>
    )
}

type DayEntry = MediaRef & { label: string; watched: boolean }

function Month({ lib, releases, series }: { lib: Library; releases: Release[]; series: TrackedSeries[] }) {
    const now = new Date()
    const [cursor, setCursor] = useState({ year: now.getFullYear(), month: now.getMonth() })
    const [picked, setPicked] = useState<string | null>(null)

    const entries = useMemo(() => {
        const map = new Map<string, DayEntry[]>()
        const add = (day: string, e: DayEntry) => map.set(day, [...(map.get(day) ?? []), e])
        const names = new Map(series.map((s) => [s.id, s.detail]))
        for (const d of diary(lib)) {
            const detail = d.type === 'dizi' ? names.get(d.id) : undefined
            const ref = detail ? { id: d.id, type: 'dizi' as const, title: detail.name, posterPath: detail.poster_path } : findRef(lib, d.type, d.id)
            if (ref) add(d.day, { ...ref, label: `${d.type === 'film' ? 'Film' : episodesLabel(d.episodes)}, izledin`, watched: true })
        }
        for (const r of releases) if (!isSeen(lib, r)) add(r.day, { id: r.id, type: r.type, title: r.title, posterPath: r.posterPath, label: `${releaseLabel(r)} ${episodeName(r.episodeTitle)}`.trimEnd() + (r.local === false ? `, ${MAIN_DATE}` : ''), watched: false })
        return map
    }, [lib, releases, series])

    const move = (n: number) => {
        const d = new Date(cursor.year, cursor.month + n, 1)
        setCursor({ year: d.getFullYear(), month: d.getMonth() })
        setPicked(null)
    }
    const isNow = cursor.year === now.getFullYear() && cursor.month === now.getMonth()
    const selected = picked ?? (isNow ? dayKey(now) : null)
    const chosen = selected ? entries.get(selected) ?? [] : []

    return (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:gap-12">
            <div>
                <div className="mb-3 flex items-center gap-1">
                    <h2 className="mr-auto text-title" aria-live="polite">{formatMonth(new Date(cursor.year, cursor.month, 1))}</h2>
                    {!isNow && <Button size="sm" variant="quiet" onClick={() => { setCursor({ year: now.getFullYear(), month: now.getMonth() }); setPicked(null) }}>Bu ay</Button>}
                    <IconButton label="Önceki ay" icon={ChevronLeft} onClick={() => move(-1)} className="size-11" />
                    <IconButton label="Sonraki ay" icon={ChevronRight} onClick={() => move(1)} className="size-11" />
                </div>
                <div aria-hidden className="edge grid grid-cols-7 pb-2 text-center">
                    {['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map((d) => <span key={d}>{d}</span>)}
                </div>
                <ol className="grid grid-cols-7 gap-1 sm:gap-1.5">
                    {monthGrid(cursor.year, cursor.month).map((d) => {
                        const key = dayKey(d)
                        const rows = entries.get(key) ?? []
                        const outside = d.getMonth() !== cursor.month
                        const today = daysFromToday(d) === 0
                        return (
                            <li key={key}>
                                <button
                                    type="button"
                                    aria-pressed={key === selected}
                                    aria-label={`${formatFull(d)}${rows.length ? `, ${rows.length} kayıt` : ''}`}
                                    onClick={() => setPicked(key)}
                                    className={cn('ay-gun', rows.some((r) => r.watched) && 'ay-gun-izlendi', rows.some((r) => !r.watched) && 'ay-gun-yayin', outside && 'opacity-50')}
                                >
                                    <span className={cn('text-sm font-semibold tabular-nums', today ? 'rounded-md bg-ink px-1.5 text-sheet' : rows.length ? 'text-ink' : 'text-ink-mute')}>{d.getDate()}</span>
                                    {rows.length > 0 && (
                                        <span className="flex max-w-full gap-1">
                                            {rows.slice(0, 2).map((r, i) => (
                                                <span key={i} className={cn('relative w-6 sm:w-9', i === 1 && 'max-sm:hidden')}>
                                                    <Poster path={r.posterPath} title="" sizes="36px" />
                                                </span>
                                            ))}
                                            {rows.length > 2 && <span className="edge self-end text-xs max-sm:hidden">+{rows.length - 2}</span>}
                                        </span>
                                    )}
                                </button>
                            </li>
                        )
                    })}
                </ol>
                <p className="edge mt-3 flex flex-wrap gap-x-5 gap-y-1">
                    <span className="inline-flex items-center gap-2"><span aria-hidden className="size-3 rounded-[3px] bg-mark" />İzlediğin gün</span>
                    <span className="inline-flex items-center gap-2"><span aria-hidden className="size-3 rounded-[3px] border-[1.5px] border-dashed border-ink-mute" />Yeni yayın var</span>
                </p>
            </div>
            <section aria-live="polite" aria-label="Seçili gün" className="self-start rounded-panel bg-sheet p-5 shadow-print">
                <h2 className="text-title">{selected ? formatFull(parseDay(selected)!) : 'Bir gün seç'}</h2>
                {chosen.length ? (
                    <ul className="mt-3 divide-y divide-line">
                        {chosen.map((e) => (
                            <li key={`${e.type}${e.id}${e.label}`}>
                                <Link href={mediaHref(e)} className="group flex items-center gap-4 py-3">
                                    <span className="relative w-12 shrink-0">
                                        <Poster path={e.posterPath} title={e.title} sizes="48px" />
                                        {e.watched && <WatchedMark className="absolute -bottom-1.5 -right-1.5 size-6" />}
                                    </span>
                                    <span className="min-w-0">
                                        <span className="line-clamp-2 font-semibold group-hover:underline group-hover:underline-offset-4">{e.title}</span>
                                        <span className="line-clamp-2 text-[0.9375rem] text-ink-soft">{e.label}</span>
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="mt-2 text-ink-soft">{selected ? 'Bu günde kayıt yok.' : 'O gün izlediklerin ve çıkan yayınlar burada görünür.'}</p>
                )}
            </section>
        </div>
    )
}

function Upcoming({ lib, releases }: { lib: Library; releases: Release[] }) {
    const today = dayKey(new Date())
    // Yapım başına bir satır: günlük diziler listeyi doldurmasın.
    const mine = useMemo(() => {
        const map = new Map<string, { first: Release; rest: number }>()
        for (const r of releases) {
            if (r.day < today || isSeen(lib, r)) continue
            const key = mediaKey(r.type, r.id)
            const row = map.get(key)
            if (row) row.rest++
            else map.set(key, { first: r, rest: 0 })
        }
        return [...map.values()]
    }, [releases, today, lib])
    const films = useAsync('vizyon', () => loadUpcomingFilms())
    const upcoming = films.data
    return (
        <div className="flex flex-col gap-14">
            {mine.length ? (
                <ul className="grid gap-x-8 gap-y-3 md:grid-cols-2 lg:grid-cols-3">
                    {mine.map(({ first: r, rest }) => (
                        <li key={`${r.type}${r.id}${releaseLabel(r)}`}>
                            <ReleaseRow lib={lib} release={r} date={[relativeDay(parseDay(r.day)!), rest > 0 && `tarihi belli ${rest} bölüm daha`].filter(Boolean).join(' · ')} />
                        </li>
                    ))}
                </ul>
            ) : (
                <EmptyState title="Takip ettiklerinden duyurulan tarih yok" action={<ButtonLink icon={Compass} variant="primary" href="/kesif?type=dizi">Dizi keşfet</ButtonLink>}>
                    Süren bir diziyi listene eklediğinde yeni bölümlerinin tarihi burada görünür.
                </EmptyState>
            )}
            {films.error ? (
                <ErrorState error={films.error} onRetry={films.reload} />
            ) : (
                <Row title="Vizyona girecek filmler" note="Gün, Türkiye vizyon tarihidir; belli değilse filmin ana tarihi yazılır ve belirtilir">
                    {upcoming ? (
                        upcoming.map((f) => (
                            <RowItem key={f.id}><PosterCard item={toCard(f, 'film')} note={`${formatDate(f.day)}${f.local ? '' : `, ${MAIN_DATE}`}`} sizes="180px" /></RowItem>
                        ))
                    ) : (
                        <li className="flex gap-4"><PosterSkeletons count={7} className="w-[8.5rem] sm:w-[10rem] lg:w-[11.25rem]" /></li>
                    )}
                </Row>
            )}
        </div>
    )
}

export default function Page() {
    return <Suspense fallback={<PageLoading />}><Calendar /></Suspense>
}
