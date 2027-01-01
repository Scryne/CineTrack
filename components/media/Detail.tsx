'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useState, type ReactNode } from 'react'
import { ExternalLink, Play } from 'lucide-react'
import type { MediaRef, MediaType } from '@/types'
import { getRatings } from '@/lib/omdb'
import { getWatchProviders, type TMDBCastMember, type TMDBVideo, type TMDBWatchProvider } from '@/lib/tmdb'
import { useAsync } from '@/hooks/useAsync'
import { ErrorState, PageLoading } from '@/components/ui/Feedback'
import { ButtonLink } from '@/components/ui/Button'
import { Row, RowItem } from '@/components/ui/Row'
import { describeError } from '@/lib/errors'
import { TmdbError } from '@/lib/tmdb'
import { imagePath } from '@/lib/images'
import { cn } from '@/lib/utils'
import { formatScore } from './Marks'
import { Poster, Still } from './Poster'

export const MetaLine = ({ parts }: { parts: (string | null | undefined | false)[] }) => (
    <p className="mt-3 tabular-nums">{parts.filter(Boolean).join(' · ')}</p>
)

/** Yapımın kendi sahnesi. Üstüne örtü konmaz; kenarları zemine doğru saydamlaşır, yazı onun dışında kalır. */
export function Scene({ path }: { path: string | null | undefined }) {
    const [failed, setFailed] = useState<string | null>(null)
    const src = imagePath(path)
    if (!src || failed === src) return null
    return (
        <div aria-hidden className="kunye-sahne">
            <Image src={src} alt="" fill sizes="(min-width: 1280px) 50vw, 100vw" preload onError={() => setFailed(src)} className="object-cover" />
        </div>
    )
}

/** Yapım künyesinin başı: sahne, büyük baskı ve yanında bilgiler. */
export function DetailHead({ item, scene, original, tagline, children }: { item: MediaRef; scene?: string | null; original?: string; tagline?: string | null; children: ReactNode }) {
    return (
        <div className="kunye">
            <Scene path={scene} />
            <div className="page">
                <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-x-5 gap-y-5 sm:grid-cols-[13rem_minmax(0,1fr)] sm:grid-rows-[auto_1fr] sm:gap-x-8 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-x-12">
                    <Poster path={item.posterPath} title={item.title} sizes="(min-width: 1024px) 256px, (min-width: 640px) 208px, 120px" priority className="self-start shadow-window sm:row-span-2" />
                    <HeadTitle title={item.title} original={original} tagline={tagline} className="self-end sm:self-start xl:max-w-[34rem]" />
                    <div className="col-span-2 min-w-0 sm:col-span-1 sm:-mt-2 xl:max-w-[34rem]">{children}</div>
                </div>
            </div>
        </div>
    )
}

export const HeadTitle = ({ title, original, tagline, className }: { title: string; original?: string; tagline?: string | null; className?: string }) => (
    <div className={cn('min-w-0', className)}>
        <h1 className="display [overflow-wrap:anywhere]">{title}</h1>
        {original && original !== title && <p className="mt-1.5">{original}</p>}
        {tagline && <p className="mt-2 hidden max-w-prose text-lg sm:block">{tagline}</p>}
    </div>
)

/** Künyenin vitrini: başlık ve satırlar. */
export const FactsCard = ({ rows }: { rows: [string, string | null | undefined][] }) => (
    <section aria-labelledby="kunye" className="vitrin">
        <h2 id="kunye" className="mb-1 text-title">Künye</h2>
        <Facts rows={rows} />
    </section>
)

/** Dış puanlar. OMDB gelmezse yalnız TMDB görünür; boş kutu ya da hata yok. */
export function Scores({ average, votes, imdbId }: { average: number; votes: number; imdbId?: string | null }) {
    const { data } = useAsync(imdbId ? `omdb:${imdbId}` : null, () => getRatings(imdbId!))
    const known = (v?: string | null) => (v && v !== 'N/A' ? v : null)
    const rows = [
        { name: 'TMDB', value: votes > 0 ? formatScore(average) : null },
        { name: 'IMDb', value: known(data?.imdbRating)?.replace('.', ',') },
        { name: 'Rotten Tomatoes', value: known(data?.rottenTomatoes)?.replace(/^(\d+)%$/, '%$1') },
        { name: 'Metacritic', value: known(data?.metacritic) },
    ].filter((r) => r.value)
    if (!rows.length) return <p className="mt-4 text-sm">Henüz puan verilmemiş.</p>
    return (
        <dl className="mt-4 flex flex-wrap gap-x-7 gap-y-2">
            {rows.map((r) => (
                <div key={r.name} className="flex items-baseline gap-1.5">
                    <dd className="order-first text-2xl font-bold tabular-nums tracking-tight">{r.value}</dd>
                    <dt className="text-sm">{r.name}</dt>
                </div>
            ))}
        </dl>
    )
}

export function Facts({ rows }: { rows: [string, string | null | undefined][] }) {
    return (
        <dl className="divide-y divide-line">
            {rows.filter(([, v]) => v).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-6 py-2.5">
                    <dt className="text-ink-mute">{k}</dt>
                    <dd className="text-right font-medium tabular-nums">{v}</dd>
                </div>
            ))}
        </dl>
    )
}

export function Providers({ id, type }: { id: string; type: MediaType }) {
    const { data, error, loading, reload } = useAsync(`nerede:${type}:${id}`, () => getWatchProviders(id, type))
    const groups: [string, TMDBWatchProvider[] | undefined][] = [
        ['Abonelik', data?.flatrate],
        ['Kirala', data?.rent],
        ['Satın al', data?.buy],
    ]
    const any = groups.some(([, g]) => g?.length)
    return (
        <section aria-labelledby="nerede" className="vitrin">
            <h2 id="nerede" className="text-title">Türkiye’de nerede</h2>
            {loading ? (
                <div className="skeleton mt-3 h-12 w-56" />
            ) : error ? (
                <p className="mt-2 text-sm text-warn">
                    Platform bilgisi gelmedi. <button type="button" onClick={reload} className="min-h-11 font-semibold underline underline-offset-4">Yeniden dene</button>
                </p>
            ) : !any ? (
                <p className="mt-2 text-ink-soft">Türkiye’de yayınlayan bir platform kayıtlı değil.</p>
            ) : (
                <div className="mt-3 flex flex-col gap-4">
                    {groups.map(([label, list]) =>
                        list?.length ? (
                            <div key={label}>
                                <h3 className="text-sm font-medium text-ink-mute">{label}</h3>
                                <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-2">
                                    {list.map((p) => (
                                        <li key={p.provider_id} className="flex items-center gap-2 font-medium">
                                            {p.logo_path && <Image src={p.logo_path} alt="" width={36} height={36} className="size-9 rounded-control" />}
                                            {p.provider_name}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ) : null
                    )}
                    {data?.link && (
                        <a href={data.link} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-ink-soft underline underline-offset-4 hover:text-ink">
                            Bütün seçenekler (JustWatch) <ExternalLink size={14} aria-hidden />
                            <span className="sr-only">yeni sekmede açılır</span>
                        </a>
                    )}
                </div>
            )}
        </section>
    )
}

export function Cast({ cast }: { cast?: TMDBCastMember[] }) {
    if (!cast?.length) return null
    return (
        <Row title="Oyuncular">
            {cast.slice(0, 20).map((a) => (
                <RowItem key={`${a.id}${a.order}`} className="w-28 sm:w-32">
                    <Link href={`/oyuncu/${a.id}`} className="group block rounded-frame">
                        <Poster path={a.profile_path} title={a.name} sizes="130px" className="kemer transition-transform duration-200 ease-out group-hover:-translate-y-1" />
                        <span className="mt-2 line-clamp-2 block text-[0.9375rem] font-semibold leading-snug">{a.name}</span>
                        <span className="mt-0.5 line-clamp-2 block text-sm text-ink-mute">{a.character}</span>
                    </Link>
                </RowItem>
            ))}
        </Row>
    )
}

export const findTrailer = (videos?: TMDBVideo[]) => {
    const youtube = videos?.filter((v) => v.site === 'YouTube') ?? []
    return youtube.find((v) => v.type === 'Trailer') ?? youtube.find((v) => v.type === 'Teaser')
}

/** Fragman istenince yüklenir; sayfa açılırken YouTube'a istek gitmez. */
export function Trailer({ video, image, title }: { video?: TMDBVideo; image: string | null; title: string }) {
    const [playing, setPlaying] = useState(false)
    if (!video) return null
    return (
        <section aria-labelledby="fragman" className="vitrin vitrin-genis">
            <h2 id="fragman" className="mb-4 text-title">Fragman</h2>
            {playing ? (
                <iframe
                    src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.key)}?autoplay=1&rel=0`}
                    title={`${title} fragmanı`}
                    allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                    className="aspect-video w-full rounded-frame bg-black"
                />
            ) : (
                <button type="button" onClick={() => setPlaying(true)} aria-label={`${title} fragmanını oynat`} className="group relative block w-full rounded-frame">
                    <Still path={image} title={title} sizes="(min-width: 1024px) 760px, 100vw" />
                    <span className="absolute bottom-4 left-4 inline-flex h-11 items-center gap-2 rounded-control bg-sheet px-4 font-semibold text-ink shadow-print transition-transform group-hover:scale-[1.03]">
                        <Play size={18} aria-hidden fill="currentColor" /> Fragmanı oynat
                    </span>
                </button>
            )}
        </section>
    )
}

/** Künye sayfalarının ortak yükleme ve hata hali. "Bulunamadı" ile "bağlantı yok" ayrı söylenir. */
export function DetailFallback({ error, onRetry }: { error: unknown; onRetry: () => void }) {
    if (!error) return <PageLoading />
    if (error instanceof TmdbError && error.kind === 'notfound') {
        const { title, body } = describeError(error)
        return (
            <div className="page py-16">
                <h1 className="display">{title}</h1>
                <p className="mt-3 text-ink-soft">{body}</p>
                <ButtonLink href="/kesif" className="mt-6">Keşfet’e dön</ButtonLink>
            </div>
        )
    }
    return <div className="page py-10"><ErrorState error={error} onRetry={onRetry} /></div>
}
