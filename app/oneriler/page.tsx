'use client'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { Bookmark, Compass, Copy, Shuffle } from 'lucide-react'
import { toggleWatchlist } from '@/lib/actions'
import { mediaHref, toCard, type CardItem } from '@/lib/cards'
import { genreName, translateGenre } from '@/lib/genres'
import { mediaKey, type Library } from '@/lib/library'
import { isKnown, uniqueCards } from '@/lib/recommend'
import { computeStats } from '@/lib/stats'
import { getByGenres, getRecommendations, getTrendingAll } from '@/lib/tmdb'
import { useAsync } from '@/hooks/useAsync'
import { useLibrary } from '@/hooks/useLibrary'
import { useMediaInfo, type MediaInfo } from '@/hooks/useStats'
import { Poster } from '@/components/media/Poster'
import { formatScore, RatingMark } from '@/components/media/Marks'
import { PosterCard } from '@/components/media/PosterCard'
import { Button, ButtonLink } from '@/components/ui/Button'
import { EmptyState, ErrorState, PageLoading, PosterSkeletons } from '@/components/ui/Feedback'
import { notify, notifyError } from '@/components/ui/notify'
import { PageHead } from '@/components/ui/PageHead'
import { Row, RowItem } from '@/components/ui/Row'

export default function RecommendationsPage() {
    const { data: lib, error, reload } = useLibrary()
    const { info, loading } = useMediaInfo(lib)
    if (error) return <div className="page py-10"><ErrorState error={error} onRetry={reload} /></div>
    if (!lib) return <PageLoading label="Öneriler hazırlanıyor" />
    return (
        <div className="page">
            <PageHead title="Sırada ne izlesen?">Öneriler işaretlediklerinden çıkar; izlediğin ve listende olan yapımlar görünmez.</PageHead>
            <div className="flex flex-col gap-10">
                {lib.watched.length === 0 ? (
                    <EmptyState title="Öneri için birkaç işaret gerekiyor" action={<ButtonLink variant="primary" icon={Compass} href="/kesif">Keşfet</ButtonLink>}>
                        İzlediğin üç beş yapımı işaretle; sevdiğin türler ve benzer yapımlar burada çıkar.
                    </EmptyState>
                ) : (
                    <>
                        {loading && !info ? <LoadingRow title="Sevdiğin türlerden" /> : info && <ByGenre lib={lib} info={info} />}
                        {lib.watched.slice(0, 3).map((w) => <Similar key={mediaKey(w.type, w.id)} source={w} lib={lib} />)}
                    </>
                )}
                <RandomPick lib={lib} />
                <Favourites lib={lib} />
            </div>
        </div>
    )
}

const LoadingRow = ({ title }: { title: string }) => (
    <section aria-label={title} aria-busy>
        <h2 className="mb-4 text-title">{title}</h2>
        <div className="flex gap-4 overflow-hidden"><PosterSkeletons count={7} className="w-[8.5rem] shrink-0 sm:w-[10rem] lg:w-[11.25rem]" /></div>
    </section>
)

function ByGenre({ lib, info }: { lib: Library; info: MediaInfo }) {
    const top = useMemo(() => {
        const { genres } = computeStats(lib.watched, lib.episodes, info.films, info.series)
        const ids = new Map([...info.films.values(), ...info.series.values()].flatMap((i) => i.genres.map((g) => [genreName(g), g.id] as const)))
        return genres.slice(0, 3).flatMap((g) => (ids.has(g.name) ? [{ name: g.name, id: ids.get(g.name)! }] : []))
    }, [lib, info])
    const { data, error, reload } = useAsync(top.length ? `turler:${top.map((t) => t.id).join('|')}` : null, async () => {
        const lists = await Promise.all((['film', 'dizi'] as const).map((type) => {
            const ids = [...new Set(top.map((t) => translateGenre(t.id, type)).filter((id): id is number => id !== null))]
            return ids.length ? getByGenres(ids, type).then((r) => r.map((x) => toCard(x, type))) : Promise.resolve<CardItem[]>([])
        }))
        return uniqueCards(lists.flat()).sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
    })
    if (!top.length) return null
    if (error) return <ErrorState error={error} onRetry={reload} />
    if (!data) return <LoadingRow title="Sevdiğin türlerden" />
    const items = data.filter((i) => !isKnown(lib, i)).slice(0, 20)
    if (!items.length) return null
    return (
        <Row title="Sevdiğin türlerden" note={`En çok izlediklerin: ${top.map((t) => t.name.toLocaleLowerCase('tr')).join(', ')}`}>
            {items.map((i) => <RowItem key={mediaKey(i.type, i.id)}><PosterCard item={i} showType sizes="180px" /></RowItem>)}
        </Row>
    )
}

function Similar({ source, lib }: { source: Library['watched'][number]; lib: Library }) {
    const title = `${source.title} izlediğin için`
    const { data, error, reload } = useAsync(`benzer:${source.type}:${source.id}`, async () => (await getRecommendations(source.id, source.type)).map((r) => toCard(r, source.type)))
    if (error) return <section aria-label={title}><h2 className="mb-4 text-title">{title}</h2><ErrorState error={error} onRetry={reload} /></section>
    if (!data) return <LoadingRow title={title} />
    const items = data.filter((i) => !isKnown(lib, i)).slice(0, 15)
    if (!items.length) return null
    return (
        <Row title={title}>
            {items.map((i) => <RowItem key={i.id}><PosterCard item={i} sizes="180px" /></RowItem>)}
        </Row>
    )
}

function RandomPick({ lib }: { lib: Library }) {
    const { data, error, reload } = useAsync('rastgele', getTrendingAll)
    const [turn, setTurn] = useState(0)
    const [order] = useState(() => Array.from({ length: 40 }, () => Math.random()))
    const [busy, setBusy] = useState(false)
    // İzlenmeyenlerden, karışık sırayla; liste bitmeden aynı yapım yinelenmez.
    const pool = useMemo(
        () => (data ?? []).map((r, i) => ({ r, k: order[i % order.length] })).sort((a, b) => a.k - b.k).map((x) => x.r).filter((r) => !lib.watchedAt.has(mediaKey(toCard(r).type, r.id))),
        [data, order, lib.watchedAt]
    )
    const pick = pool.length ? pool[turn % pool.length] : null
    if (error) return <ErrorState error={error} onRetry={reload} />
    if (!data) return <div className="skeleton h-64" />
    if (!pick) return null
    const item = toCard(pick)
    const listed = lib.inList.has(mediaKey(item.type, item.id))
    return (
        <section aria-labelledby="rastgele">
            <h2 id="rastgele" className="mb-4 text-title">Seçemiyorsan</h2>
            <div className="flex gap-5 rounded-panel bg-sheet p-4 shadow-print sm:gap-8 sm:p-6">
                <Link href={mediaHref(item)} aria-label={item.title} className="w-28 shrink-0 self-start sm:w-44"><Poster path={item.posterPath} title={item.title} sizes="180px" /></Link>
                <div className="min-w-0 flex-1" aria-live="polite">
                    <h3 className="text-xl leading-tight sm:text-2xl">{item.title}</h3>
                    <p className="edge mt-1">{[item.type === 'film' ? 'Film' : 'Dizi', item.year, item.score && `TMDB ${formatScore(item.score)}`].filter(Boolean).join(' · ')}</p>
                    <p className="mt-3 line-clamp-4 max-w-prose text-ink-soft">{pick.overview || 'Bu yapım için Türkçe özet yok.'}</p>
                    <div className="mt-5 flex flex-wrap gap-2">
                        <Button variant="primary" icon={Shuffle} onClick={() => setTurn(turn + 1)}>Başka öner</Button>
                        <Button icon={Bookmark} aria-pressed={listed} busy={busy} onClick={async () => { setBusy(true); await toggleWatchlist(item, lib); setBusy(false) }}>{listed ? 'Listende' : 'Listeme ekle'}</Button>
                    </div>
                </div>
            </div>
        </section>
    )
}

function Favourites({ lib }: { lib: Library }) {
    const items = useMemo(() => lib.ratings.filter((r) => r.rating >= 8).sort((a, b) => b.rating - a.rating), [lib.ratings])
    const copy = async () => {
        const text = `Benim favorilerim\n\n${items.map((r, i) => `${i + 1}. ${r.title} (${r.rating}/10)`).join('\n')}`
        try {
            await navigator.clipboard.writeText(text)
            notify('Liste kopyalandı')
        } catch {
            notifyError('Kopyalanamadı. Tarayıcının pano iznini denetle.')
        }
    }
    return (
        <section aria-labelledby="favori">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h2 id="favori" className="text-title">Arkadaşına önereceklerin</h2>
                    <p className="mt-1 text-sm text-ink-mute">8 ve üstü puan verdiklerin</p>
                </div>
                {items.length > 0 && <Button size="sm" icon={Copy} onClick={copy}>Listeyi kopyala</Button>}
            </div>
            {items.length ? (
                <ol className="grid grid-cols-1 gap-x-10 rounded-panel bg-sheet px-4 py-2 shadow-print sm:px-5 md:grid-cols-2">
                    {items.map((r, i) => (
                        <li key={mediaKey(r.type, r.id)}>
                            <Link href={mediaHref(r)} className="group flex items-center gap-4 py-2.5 -outline-offset-2">
                                <span className="edge w-6 text-right">{i + 1}</span>
                                <Poster path={r.posterPath} title="" sizes="40px" className="w-10 shrink-0" />
                                <span className="min-w-0 flex-1 truncate font-semibold group-hover:underline group-hover:underline-offset-4">{r.title}</span>
                                <RatingMark value={r.rating} />
                            </Link>
                        </li>
                    ))}
                </ol>
            ) : (
                <p className="text-ink-soft">Bir yapıma 8 ya da üstü puan verdiğinde buraya girer; listeyi tek dokunuşla kopyalarsın.</p>
            )}
        </section>
    )
}
