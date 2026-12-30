'use client'
import { useMemo, useSyncExternalStore } from 'react'
import { Compass } from 'lucide-react'
import { addDays, formatFull, parseDay, relativeDay, startOfDay, startOfWeek } from '@/lib/dates'
import type { Library } from '@/lib/library'
import { mediaKey } from '@/lib/library'
import { personalPicks } from '@/lib/recommend'
import { releaseLabel, releasesBetween, type Release } from '@/lib/schedule'
import { getTrendingMovies, getTrendingSeries, type TMDBMovieResult, type TMDBSeriesResult } from '@/lib/tmdb'
import { isLocalMode } from '@/lib/dataMode'
import { useAsync } from '@/hooks/useAsync'
import { useLibrary } from '@/hooks/useLibrary'
import { useReleases, useTracked, type TrackedSeries } from '@/hooks/useTracked'
import { CorruptNotice } from '@/components/profil/CorruptNotice'
import { GenreExplorer } from '@/components/home/GenreExplorer'
import { TimeStrip } from '@/components/home/TimeStrip'
import { ResumeFilm, UpNextItem } from '@/components/home/UpNext'
import { WeeklyFive } from '@/components/home/WeeklyFive'
import { PosterCard, toCard, type CardItem } from '@/components/media/PosterCard'
import { ButtonLink } from '@/components/ui/Button'
import { ErrorState, PartialNotice, PosterSkeletons } from '@/components/ui/Feedback'
import { Row, RowItem } from '@/components/ui/Row'

const MAX_NEXT = 6
const noop = () => () => {}

/** Sayfanın başlığı: arşivin şu anki halini bir cümleyle söyler. */
function headline(waiting: number, upcoming: Release[], hasSeries: boolean): string {
    const first = upcoming[0]
    const when = first && relativeDay(parseDay(first.day)!)
    const soon = first && `${first.title}${first.type === 'dizi' ? ` ${releaseLabel(first)}` : ''} ${when} çıkıyor`
    if (waiting > 0 && upcoming.length > 1) return `Sırada ${waiting} dizi var, bu hafta ${upcoming.length} yeni yayın çıkıyor.`
    if (waiting > 0) return soon ? `Sırada ${waiting} dizi var. ${soon}.` : `Sırada ${waiting} dizi var.`
    if (soon) return `Sırada bekleyen bölüm yok. ${soon}.`
    return hasSeries ? 'Yayınlanan her bölümü izledin.' : 'Sırada bir şey yok. Yeni bir film ya da dizi seç.'
}

export default function TodayPage() {
    const { data: lib, error: libError } = useLibrary()
    const tracked = useTracked(lib)
    const { releases, failed: releasesFailed, loading: releasesLoading } = useReleases(lib, tracked.series, Boolean(lib) && !tracked.loading)
    const mounted = useSyncExternalStore(noop, () => true, () => false)

    const next = useMemo(() => (lib ? inProgress(tracked.series, lib) : []), [tracked.series, lib])
    const films = useMemo(
        () => lib?.progress.filter((p) => p.type === 'film' && !lib.watchedAt.has(mediaKey('film', p.tmdbId))).slice(0, 2) ?? [],
        [lib]
    )
    const upcoming = useMemo(() => {
        const today = startOfDay(new Date())
        return releasesBetween(releases, today, addDays(startOfWeek(today), 6))
    }, [releases])

    const ready = lib && !tracked.loading && !releasesLoading
    const empty = lib?.isEmpty ?? false

    return (
        <>
            <div className="page pb-6 pt-8 sm:pt-10">
                <p className="edge min-h-[1.35em]">{mounted && formatFull(new Date())}</p>
                <h1 className="display mt-1 min-h-[2.16em] max-w-3xl sm:min-h-[1.08em]">
                    {libError ? 'Arşivin açılamadı.' : empty ? 'Arşivin boş. İlk filmini işaretleyerek başla.' : ready ? headline(next.length, upcoming, tracked.series.length > 0) : <span className="skeleton block h-[1em] w-4/5" />}
                </h1>
                {empty && (
                    <div className="mt-4 max-w-2xl">
                        <p className="text-ink-soft">
                            Afişin altındaki tik “izledim”, yer imi “izleyeceğim” demek. Dizilerde sıradaki bölümü ve yeni bölümlerin tarihini
                            burada görürsün.{isLocalMode && ' Kayıtların yalnız bu tarayıcıda durur.'}
                        </p>
                        <div className="mt-4 flex flex-wrap gap-2">
                            <ButtonLink variant="primary" icon={Compass} href="/kesif">Keşfet</ButtonLink>
                            {isLocalMode ? <ButtonLink href="/profil#veri">Yedekten geri yükle</ButtonLink> : <ButtonLink href="/auth">Giriş yap</ButtonLink>}
                        </div>
                    </div>
                )}
                {libError ? (
                    <p role="alert" className="mt-3 max-w-prose text-warn">
                        Tarayıcı deposu okunamıyor. Gizli penceredeysen normal pencerede aç; değilse tarayıcının site verisi iznini denetle.
                    </p>
                ) : null}
                <CorruptNotice className="mt-5" />
            </div>

            {lib && !empty && (tracked.loading ? <div className="skeleton h-[13.5rem] rounded-none" /> : <TimeStrip lib={lib} series={tracked.series} releases={releases} loading={releasesLoading} />)}

            <div className="page mt-10 flex flex-col gap-14 sm:gap-16">
                {lib && !empty && (
                    <section aria-label="Sırada">
                        <div className="mb-4 flex items-end justify-between gap-4">
                            <h2 className="text-title">Sırada</h2>
                            <ButtonLink size="sm" variant="quiet" className="-mb-2" href="/dizilerim">Dizilerim</ButtonLink>
                        </div>
                        {(tracked.failed > 0 || releasesFailed > 0) && (
                            <PartialNotice onRetry={tracked.reload}>Bazı yapımların bilgisi gelmedi; burada eksik olabilir.</PartialNotice>
                        )}
                        {tracked.error ? (
                            <ErrorState error={tracked.error} onRetry={tracked.reload} />
                        ) : tracked.loading ? (
                            <div className="grid gap-x-10 lg:grid-cols-2">
                                {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton mb-4 h-32" />)}
                            </div>
                        ) : next.length + films.length > 0 ? (
                            <ul className="grid grid-cols-1 gap-x-10 border-b border-line lg:grid-cols-2">
                                {next.slice(0, MAX_NEXT).map((s) => <UpNextItem key={s.id} item={s} lib={lib} />)}
                                {films.map((f) => <ResumeFilm key={f.tmdbId} item={f} />)}
                            </ul>
                        ) : (
                            <p className="max-w-prose text-ink-soft">
                                Bir dizinin bölümünü işaretlediğinde sıradaki bölüm burada bekler. Başlamadıkların{' '}
                                <a href="/dizilerim" className="font-semibold text-ink underline underline-offset-4">Dizilerim</a> sayfasında.
                            </p>
                        )}
                    </section>
                )}
                <Discovery lib={lib} />
            </div>
        </>
    )
}

/** Başlanmış ve izlenecek bölümü olan diziler. */
function inProgress(series: TrackedSeries[], lib: Library) {
    return series.filter((s) => s.progress.remaining > 0 && (s.progress.watched > 0 || lib.progress.some((p) => p.type === 'dizi' && p.tmdbId === s.id)))
}

function Discovery({ lib }: { lib: Library | null }) {
    const films = useAsync('trend:film', getTrendingMovies)
    const series = useAsync('trend:dizi', getTrendingSeries)
    const seedKey = lib ? `sana:${lib.ratings.length}:${lib.watched.length}` : null
    const picks = useAsync(seedKey, () => personalPicks(lib!))
    const personal = picks.data ?? picks.previous ?? []

    if (films.error && series.error) {
        return <ErrorState error={films.error} onRetry={() => { films.reload(); series.reload() }} />
    }
    return (
        <>
            {films.data && <WeeklyFive films={films.data.filter((f) => f.backdrop_path && f.poster_path).slice(0, 5)} />}
            {personal.length > 0 && <CardRow title="Sana özel" note="Yüksek puan verdiklerine ve son izlediklerine göre" href="/oneriler" items={personal} />}
            <TrendRow title="Bu hafta filmlerde" href="/kesif?type=film" query={films} />
            <TrendRow title="Bu hafta dizilerde" href="/kesif?type=dizi" query={series} />
            <GenreExplorer />
        </>
    )
}

function CardRow({ title, note, href, items }: { title: string; note?: string; href?: string; items: CardItem[] }) {
    return (
        <Row title={title} note={note} href={href}>
            {items.map((i) => (
                <RowItem key={`${i.type}${i.id}`}><PosterCard item={i} sizes="170px" /></RowItem>
            ))}
        </Row>
    )
}

function TrendRow({ title, href, query }: {
    title: string
    href: string
    query: { data?: (TMDBMovieResult | TMDBSeriesResult)[]; error?: unknown; reload: () => void }
}) {
    if (query.data) return <CardRow title={title} href={href} items={query.data.map((r) => toCard(r))} />
    return (
        <section aria-label={title}>
            <h2 className="mb-4 text-title">{title}</h2>
            {query.error ? <ErrorState error={query.error} onRetry={query.reload} /> : <div className="flex gap-4 overflow-hidden"><PosterSkeletons count={7} className="w-[8.5rem] shrink-0 sm:w-[10rem]" /></div>}
        </section>
    )
}
