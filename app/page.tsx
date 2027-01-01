'use client'
import { useMemo, useSyncExternalStore, type ReactNode } from 'react'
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
import { CityScene } from '@/components/home/CityScene'
import { TimeStrip } from '@/components/home/TimeStrip'
import { ResumeFilm } from '@/components/home/UpNext'
import { WeeklyFive } from '@/components/home/WeeklyFive'
import { PosterCard, toCard, type CardItem } from '@/components/media/PosterCard'
import { ButtonLink } from '@/components/ui/Button'
import { ErrorState, PartialNotice, PosterSkeletons } from '@/components/ui/Feedback'
import { Highlight } from '@/components/ui/PageHead'
import { Row, RowItem } from '@/components/ui/Row'
import { useStarterCity } from '@/hooks/useStarterCity'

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

    const starter = useStarterCity(lib?.isEmpty ?? false)
    const { street, far } = useMemo(() => {
        const on = new Set(next.map((s) => s.id))
        const others = tracked.series.filter((s) => !on.has(s.id))
        // İzlenmekte olan dizi yoksa sokakta bekleyen ve bitenler durur.
        return next.length ? { street: next, far: others } : { street: others, far: [] }
    }, [next, tracked.series])
    const filmsSeen = lib?.watched.filter((w) => w.type === 'film').length ?? 0
    const seen = lib?.episodes.length ?? 0

    const ready = lib && !tracked.loading && !releasesLoading
    const empty = lib?.isEmpty ?? false

    return (
        <>
            <CityScene
                lib={lib}
                street={empty ? starter : street}
                far={empty ? [] : far}
                loading={!libError && (tracked.loading || (empty && starter.length === 0))}
                label={empty ? 'Bu haftanın dizileri' : next.length ? 'İzlemekte olduğun diziler' : 'Dizilerin'}
            >
                <p className="min-h-[1.5em] font-semibold">{mounted && formatFull(new Date())}</p>
                <h1 className="display mt-1 max-w-2xl">
                    {libError ? 'Arşivin açılamadı.' : empty ? 'Şehrin seni bekliyor. İlk bölümünü işaretle.' : ready ? <Highlight>{headline(next.length, upcoming, tracked.series.length > 0)}</Highlight> : <span className="skeleton block h-[2.1em] w-4/5" />}
                </h1>
                <p className="mt-3 max-w-xl max-lg:text-[0.9375rem]">
                    {empty ? 'Aşağıda bu haftanın dizileri var: her bina bir dizi, her kat bir sezon, her pencere bir bölüm.' : 'Her bina bir dizi, her kat bir sezon, her pencere bir bölüm.'}
                    {empty && <span className="max-sm:hidden"> Filmler gökyüzünde birikir.</span>}
                </p>
                {empty && (
                    <div className="mt-4 flex flex-wrap gap-2">
                        <ButtonLink variant="primary" icon={Compass} href="/kesif">Film ve dizi bul</ButtonLink>
                        {isLocalMode ? <ButtonLink href="/profil#veri">Yedekten geri yükle</ButtonLink> : <ButtonLink href="/auth">Giriş yap</ButtonLink>}
                        {isLocalMode && <p className="w-full text-sm max-sm:hidden">Kayıtların yalnız bu tarayıcıda durur, hesap gerekmez.</p>}
                    </div>
                )}
                {!empty && lib && (
                    <dl className="sayilar">
                        <div><dd>{seen.toLocaleString('tr-TR')}</dd><dt>bölüm izledin</dt></div>
                        <div><dd>{filmsSeen.toLocaleString('tr-TR')}</dd><dt>film, gökte</dt></div>
                        {far.length > 0 && <div><dd>{far.length.toLocaleString('tr-TR')}</dd><dt>dizi daha, ufukta</dt></div>}
                    </dl>
                )}
                {libError ? (
                    <p role="alert" className="mt-3 max-w-prose rounded-control bg-sheet p-4 text-warn">
                        Tarayıcı deposu okunamıyor. Gizli penceredeysen normal pencerede aç; değilse tarayıcının site verisi iznini denetle.
                    </p>
                ) : null}
                <CorruptNotice className="mt-5" />
            </CityScene>

            <div className="page mt-8 flex flex-col gap-14 sm:mt-10 sm:gap-16">
                {lib && !empty && (
                    <section aria-label="Sokağın durumu" className="-mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                        <p className="text-ink-soft">
                            {next.length
                                ? 'Bir binaya dokun, sıradaki bölümünü işaretle.'
                                : 'Bir dizinin bölümünü işaretlediğinde sıradaki bölümü burada bekler.'}
                        </p>
                        <ButtonLink href="/dizilerim">Bütün dizilerim</ButtonLink>
                        {(tracked.failed > 0 || releasesFailed > 0) && (
                            <PartialNotice onRetry={tracked.reload}>Bazı yapımların bilgisi gelmedi; burada eksik olabilir.</PartialNotice>
                        )}
                        {tracked.error ? <ErrorState error={tracked.error} onRetry={tracked.reload} className="w-full" /> : null}
                    </section>
                )}
                {films.length > 0 && (
                    <section aria-label="Yarım kalan filmler">
                        <h2 className="mb-4 text-title">Yarım kalan filmler</h2>
                        <ul className="grid gap-4 lg:grid-cols-2">{films.map((f) => <ResumeFilm key={f.tmdbId} item={f} />)}</ul>
                    </section>
                )}
                <Discovery lib={lib}>
                    {lib && !empty && (tracked.loading ? <div className="skeleton h-52 rounded-panel" /> : <TimeStrip lib={lib} series={tracked.series} releases={releases} loading={releasesLoading} />)}
                </Discovery>
            </div>
        </>
    )
}

/** Başlanmış ve izlenecek bölümü olan diziler. */
function inProgress(series: TrackedSeries[], lib: Library) {
    return series.filter((s) => s.progress.remaining > 0 && (s.progress.watched > 0 || lib.progress.some((p) => p.type === 'dizi' && p.tmdbId === s.id)))
}

/** Keşif satırları. `children` (zaman şeridi) haftanın filmlerinden sonra gelir; öneriler gelmese de görünür. */
function Discovery({ lib, children }: { lib: Library | null; children: ReactNode }) {
    const films = useAsync('trend:film', getTrendingMovies)
    const series = useAsync('trend:dizi', getTrendingSeries)
    const seedKey = lib ? `sana:${lib.ratings.length}:${lib.watched.length}` : null
    const picks = useAsync(seedKey, () => personalPicks(lib!))
    const personal = picks.data ?? picks.previous ?? []

    if (films.error && series.error) {
        return <>{children}<ErrorState error={films.error} onRetry={() => { films.reload(); series.reload() }} /></>
    }
    return (
        <>
            {films.data && <WeeklyFive films={films.data.filter((f) => f.backdrop_path && f.poster_path).slice(0, 5)} />}
            {children}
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
                <RowItem key={`${i.type}${i.id}`}><PosterCard item={i} sizes="180px" /></RowItem>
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
            {query.error ? <ErrorState error={query.error} onRetry={query.reload} /> : <div className="flex gap-4 overflow-hidden"><PosterSkeletons count={7} className="w-[8.5rem] shrink-0 sm:w-[10rem] lg:w-[11.25rem]" /></div>}
        </section>
    )
}
