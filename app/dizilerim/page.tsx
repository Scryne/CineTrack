'use client'
import Link from 'next/link'
import { Suspense, useMemo, useState, type ReactNode } from 'react'
import { Compass } from 'lucide-react'
import { daysFromToday, formatMinutes, parseDay, relativeDay } from '@/lib/dates'
import { lastWatchedAt, type Library } from '@/lib/library'
import { useLibrary } from '@/hooks/useLibrary'
import { oneOf, useQuery } from '@/hooks/useQuery'
import { episodeMinutes } from '@/hooks/useStats'
import { useTracked, type TrackedSeries } from '@/hooks/useTracked'
import { Poster } from '@/components/media/Poster'
import { RatingMark } from '@/components/media/Marks'
import { SeasonStrip } from '@/components/series/SeasonStrip'
import { seriesStatus } from '@/components/series/SeriesDetail'
import { UpNextItem } from '@/components/home/UpNext'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState, ErrorState, PageLoading, PartialNotice } from '@/components/ui/Feedback'
import { NextPanel } from '@/components/city/NextPanel'
import { Street } from '@/components/city/Street'
import { useMedia } from '@/hooks/useMedia'
import { PageHead } from '@/components/ui/PageHead'
import { Segmented, Tabs } from '@/components/ui/Tabs'

const TABS = ['devam', 'bekleyen', 'tamam'] as const
type Tab = (typeof TABS)[number]
const SORTS = ['son', 'ilerleme', 'ad'] as const
const VIEWS = ['sehir', 'liste'] as const
const SCALES = ['uzak', 'orta', 'yakin'] as const
/** Uzaklığa göre en yüksek binanın boyu: geniş ekran, telefon. */
const HEIGHT = { uzak: [92, 74], orta: [168, 124], yakin: [264, 196] } as const

/** Devam: başlanmış ve izlenecek bölüm var. Tamam: yayınlanan her bölüm izlendi. Bekleyen: henüz başlanmadı. */
function bucket(s: TrackedSeries, lib: Library): Tab {
    const { watched, remaining, aired } = s.progress
    if (lib.watchedAt.has(`dizi:${s.id}`) && watched === 0) return 'tamam'
    if (aired > 0 && remaining === 0) return 'tamam'
    if (watched > 0 || lib.progress.some((p) => p.type === 'dizi' && p.tmdbId === s.id)) return 'devam'
    return 'bekleyen'
}

const LABEL: Record<Tab, string> = { devam: 'İzlemekte olduğun diziler', bekleyen: 'Başlamadığın diziler', tamam: 'Tamamladığın diziler' }

const EMPTY: Record<Tab, [string, string]> = {
    devam: ['İzlemekte olduğun dizi yok', 'Bir dizinin ilk bölümünü işaretlediğinde burada, sıradaki bölümüyle görünür.'],
    bekleyen: ['Bekleyen dizi yok', 'Listene eklediğin ama başlamadığın diziler burada durur.'],
    tamam: ['Henüz tamamladığın dizi yok', 'Yayınlanan her bölümünü izlediğin diziler buraya geçer.'],
}

function MySeries() {
    const { data: lib, error: libError, reload } = useLibrary()
    const tracked = useTracked(lib)
    const { params, update } = useQuery()
    const tab = oneOf(params.get('sekme'), TABS, 'devam')
    const sort = oneOf(params.get('sirala'), SORTS, 'son')

    const view = oneOf(params.get('gorunum'), VIEWS, 'sehir')
    const wide = useMedia('(min-width: 1024px)')
    const [picked, setPicked] = useState<string | null>(null)

    const groups = useMemo(() => {
        const g: Record<Tab, TrackedSeries[]> = { devam: [], bekleyen: [], tamam: [] }
        if (lib) for (const s of tracked.series) g[bucket(s, lib)].push(s)
        return g
    }, [tracked.series, lib])
    const rows = useMemo(() => {
        const ratio = (s: TrackedSeries) => (s.progress.aired ? s.progress.watched / s.progress.aired : 0)
        const list = [...groups[tab]]
        if (sort === 'ad') list.sort((a, b) => a.detail.name.localeCompare(b.detail.name, 'tr'))
        if (sort === 'ilerleme') list.sort((a, b) => ratio(b) - ratio(a))
        return list
    }, [groups, tab, sort])

    // Çok dizili şehir uzaktan açılır; seçim adreste durur.
    const scale = oneOf(params.get('olcek'), SCALES, rows.length > 24 || !wide ? 'uzak' : 'orta')
    const selected = rows.find((s) => s.id === picked) ?? rows[0]

    if (libError) return <div className="page py-10"><ErrorState error={libError} onRetry={reload} /></div>
    if (!lib || tracked.loading) return <PageLoading label="Diziler yükleniyor" />

    const left = groups.devam.reduce((n, s) => n + s.progress.remaining, 0)
    return (
        <div className="page">
            <PageHead title={groups.devam.length ? `${groups.devam.length} dizide ${left.toLocaleString('tr-TR')} bölümün var.` : 'Dizilerim'}>
                {groups.devam.length ? 'Sıradaki bölümü işaretle, binanda bir pencere daha yansın.' : null}
            </PageHead>
            {tracked.failed > 0 && <PartialNotice onRetry={tracked.reload}>{tracked.failed} dizinin bilgisi gelmedi; aşağıda eksik.</PartialNotice>}
            {tracked.pending > 0 && <p role="status" className="mb-2 text-sm text-ink-mute">{tracked.pending} dizi daha yükleniyor.</p>}
            {tracked.error ? (
                <ErrorState error={tracked.error} onRetry={tracked.reload} />
            ) : (
                <Tabs
                    label="Dizi durumu"
                    value={tab}
                    onChange={(v) => update({ sekme: v === 'devam' ? null : v })}
                    items={[
                        { value: 'devam', label: 'Devam ediyorum', count: groups.devam.length },
                        { value: 'bekleyen', label: 'Başlamadım', count: groups.bekleyen.length },
                        { value: 'tamam', label: 'Tamamladım', count: groups.tamam.length },
                    ]}
                >
                    {rows.length === 0 ? (
                        <EmptyState title={EMPTY[tab][0]} className="mt-6" action={<ButtonLink variant="primary" icon={Compass} href="/kesif?type=dizi">Dizi keşfet</ButtonLink>}>
                            {EMPTY[tab][1]}
                        </EmptyState>
                    ) : (
                        <>
                            <div className="flex flex-wrap items-center gap-2 py-4">
                                <Segmented label="Görünüm" value={view} onChange={(v) => update({ gorunum: v === 'sehir' ? null : v })} items={[{ value: 'sehir', label: 'Şehir' }, { value: 'liste', label: 'Liste' }]} />
                                {view === 'sehir' && (
                                    <Segmented label="Yakınlık" value={scale} onChange={(v) => update({ olcek: v })} items={[{ value: 'uzak', label: 'Uzak' }, { value: 'orta', label: 'Orta' }, { value: 'yakin', label: 'Yakın' }]} />
                                )}
                                <select aria-label="Sıralama" className="field w-auto sm:ml-auto" value={sort} onChange={(e) => update({ sirala: e.target.value === 'son' ? null : e.target.value })}>
                                    <option value="son">Son dokunduğum</option>
                                    <option value="ilerleme">En çok ilerleyen</option>
                                    <option value="ad">Ada göre</option>
                                </select>
                            </div>
                            {view === 'sehir' ? (
                                <div className="mahalle-alan">
                                    <Street wrap items={rows} lib={lib} selected={selected.id} onSelect={setPicked} height={HEIGHT[scale][wide ? 0 : 1]} label={LABEL[tab]} />
                                    <NextPanel item={selected} lib={lib} />
                                </div>
                            ) : tab === 'devam' ? (
                                <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                                    {rows.map((s) => <UpNextItem key={s.id} item={s} lib={lib} />)}
                                </ul>
                            ) : (
                                <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                                    {rows.map((s) => <SeriesRow key={s.id} item={s} lib={lib} tab={tab} />)}
                                </ul>
                            )}
                        </>
                    )}
                </Tabs>
            )}
        </div>
    )
}

function SeriesRow({ item, lib, tab }: { item: TrackedSeries; lib: Library; tab: Tab }) {
    const { detail, progress, id } = item
    const minutes = episodeMinutes(detail)
    const added = lib.watchlist.find((w) => w.type === 'dizi' && w.id === id)?.addedAt
    const last = lastWatchedAt(lib, id)
    const rating = lib.rating.get(`dizi:${id}`)
    const next = detail.next_episode_to_air
    const nextDate = parseDay(next?.air_date)
    const waited = added ? -daysFromToday(new Date(added)) : null
    const facts: ReactNode[] = tab === 'tamam'
        ? [
              nextDate && next ? `${next.season_number}. sezon ${next.episode_number}. bölüm ${relativeDay(nextDate)}` : seriesStatus(detail.status),
              progress.watched > 0 && `${formatMinutes(progress.watched * minutes)} izledin`,
              last && `son: ${relativeDay(new Date(last))}`,
          ]
        : [
              progress.aired > 0 ? `${progress.aired.toLocaleString('tr-TR')} bölüm, ${formatMinutes(progress.aired * minutes)}` : 'Henüz yayınlanmadı',
              waited !== null && (waited > 0 ? `${waited.toLocaleString('tr-TR')} gündür bekliyor` : 'Bugün ekledin'),
          ]
    return (
        <li className="rounded-panel bg-sheet shadow-print">
            <Link href={`/dizi/${id}`} className="group flex gap-4 rounded-panel p-3 sm:p-4">
                <Poster path={detail.poster_path} title={detail.name} sizes="80px" className="w-20 shrink-0 self-start" />
                <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-3">
                        <span className="line-clamp-2 text-lg font-semibold leading-snug group-hover:underline group-hover:underline-offset-4">{detail.name}</span>
                        {rating && <RatingMark value={rating} />}
                    </span>
                    <span className="edge mt-1 block">{facts.filter(Boolean).join(' · ')}</span>
                    <span className="mt-3 flex flex-col gap-1.5">
                        {progress.seasons.slice(0, 6).map((s) => <SeasonStrip key={s.seasonNumber} season={s} className="max-w-sm" />)}
                        {progress.seasons.length > 6 && <span className="edge">ve {progress.seasons.length - 6} sezon daha</span>}
                    </span>
                </span>
            </Link>
        </li>
    )
}

export default function Page() {
    return <Suspense fallback={<PageLoading />}><MySeries /></Suspense>
}
