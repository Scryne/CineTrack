'use client'
import Link from 'next/link'
import { Suspense, useMemo, type ReactNode } from 'react'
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
import { PageHead } from '@/components/ui/PageHead'
import { Tabs } from '@/components/ui/Tabs'

const TABS = ['devam', 'bekleyen', 'tamam'] as const
type Tab = (typeof TABS)[number]
const SORTS = ['son', 'ilerleme', 'ad'] as const

/** Devam: başlanmış ve izlenecek bölüm var. Tamam: yayınlanan her bölüm izlendi. Bekleyen: henüz başlanmadı. */
function bucket(s: TrackedSeries, lib: Library): Tab {
    const { watched, remaining, aired } = s.progress
    if (lib.watchedAt.has(`dizi:${s.id}`) && watched === 0) return 'tamam'
    if (aired > 0 && remaining === 0) return 'tamam'
    if (watched > 0 || lib.progress.some((p) => p.type === 'dizi' && p.tmdbId === s.id)) return 'devam'
    return 'bekleyen'
}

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

    if (libError) return <div className="page py-10"><ErrorState error={libError} onRetry={reload} /></div>
    if (!lib || tracked.loading) return <PageLoading label="Diziler yükleniyor" />

    const left = groups.devam.reduce((n, s) => n + s.progress.remaining, 0)
    return (
        <div className="page">
            <PageHead title={groups.devam.length ? `${groups.devam.length} dizide ${left.toLocaleString('tr-TR')} bölümün var.` : 'Dizilerim'}>
                {groups.devam.length ? 'Sıradaki bölümü işaretle, şerit bir kare ilerlesin.' : null}
            </PageHead>
            {tracked.failed > 0 && <PartialNotice onRetry={tracked.reload}>{tracked.failed} dizinin bilgisi gelmedi; aşağıda eksik.</PartialNotice>}
            {tracked.hidden > 0 && <p className="mb-2 text-sm text-ink-mute">En son dokunduğun 40 dizi gösteriliyor; {tracked.hidden} dizi daha Koleksiyon’da.</p>}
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
                            <div className="flex justify-end py-4">
                                <select aria-label="Sıralama" className="field w-auto" value={sort} onChange={(e) => update({ sirala: e.target.value === 'son' ? null : e.target.value })}>
                                    <option value="son">Son dokunduğum</option>
                                    <option value="ilerleme">En çok ilerleyen</option>
                                    <option value="ad">Ada göre</option>
                                </select>
                            </div>
                            {tab === 'devam' ? (
                                <ul className="grid grid-cols-1 gap-x-10 border-b border-line lg:grid-cols-2">
                                    {rows.map((s) => <UpNextItem key={s.id} item={s} lib={lib} />)}
                                </ul>
                            ) : (
                                <ul className="grid grid-cols-1 gap-x-10 border-b border-line lg:grid-cols-2">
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
              nextDate && next ? `S${next.season_number} B${next.episode_number} ${relativeDay(nextDate)}` : seriesStatus(detail.status),
              progress.watched > 0 && `${formatMinutes(progress.watched * minutes)} izledin`,
              last && `son: ${relativeDay(new Date(last))}`,
          ]
        : [
              progress.aired > 0 ? `${progress.aired.toLocaleString('tr-TR')} bölüm, ${formatMinutes(progress.aired * minutes)}` : 'Henüz yayınlanmadı',
              waited !== null && (waited > 0 ? `${waited.toLocaleString('tr-TR')} gündür bekliyor` : 'Bugün ekledin'),
          ]
    return (
        <li className="border-t border-line">
            <Link href={`/dizi/${id}`} className="group flex gap-4 py-4 -outline-offset-2">
                <Poster path={detail.poster_path} title={detail.name} sizes="80px" className="w-20 shrink-0 self-start" />
                <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-3">
                        <span className="condensed line-clamp-2 text-lg font-semibold leading-snug group-hover:underline group-hover:underline-offset-4">{detail.name}</span>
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
