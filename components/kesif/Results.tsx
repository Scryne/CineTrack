'use client'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { discover, type TMDBMovieResult, type TMDBSeriesResult } from '@/lib/tmdb'
import { startLoad } from '@/lib/utils'
import { useLibrary } from '@/hooks/useLibrary'
import { mediaKey } from '@/lib/library'
import { mediaHref, toCard } from '@/lib/cards'
import { Button } from '@/components/ui/Button'
import { EmptyState, ErrorState, PosterSkeletons } from '@/components/ui/Feedback'
import { PosterCard, PosterGrid, QuickActions } from '@/components/media/PosterCard'
import { Poster } from '@/components/media/Poster'
import { formatScore, WatchedMark } from '@/components/media/Marks'
import { toFilters, type ExploreState } from './filters'

type Item = TMDBMovieResult | TMDBSeriesResult

/** Süzgeç değişince bileşen baştan kurulur (key), eski sayfanın geç yanıtı yeni listeye karışmaz. */
export function Results({ state, view, onReset }: { state: ExploreState; view: 'izgara' | 'liste'; onReset: () => void }) {
    const [items, setItems] = useState<Item[]>([])
    const [page, setPage] = useState({ number: 0, last: 1, total: 0 })
    const [error, setError] = useState<unknown>(null)
    const [loading, setLoading] = useState(true)
    const alive = useRef(true)
    const pending = useRef(false)
    const sentinel = useRef<HTMLDivElement>(null)

    const load = useCallback(async (n: number) => {
        if (pending.current) return
        pending.current = true
        setLoading(true)
        setError(null)
        try {
            const data = await discover(toFilters(state, n), state.type)
            if (!alive.current) return
            // Sayfalar arasında sıra kayınca aynı yapım iki kez gelebilir.
            setItems((prev) => {
                const seen = new Set(prev.map((p) => p.id))
                return [...prev, ...data.results.filter((r) => !seen.has(r.id))]
            })
            setPage({ number: n, last: data.totalPages, total: data.totalResults })
        } catch (e) {
            if (alive.current) setError(e)
        } finally {
            pending.current = false
            if (alive.current) setLoading(false)
        }
    }, [state])

    useEffect(() => {
        alive.current = true
        startLoad(() => load(1))
        return () => {
            alive.current = false
            pending.current = false
        }
    }, [load])

    const more = page.number > 0 && page.number < page.last
    const next = page.number + 1
    useEffect(() => {
        const el = sentinel.current
        if (!el || !more || error) return
        const observer = new IntersectionObserver(([e]) => e.isIntersecting && void load(next), { rootMargin: '600px' })
        observer.observe(el)
        return () => observer.disconnect()
    }, [more, error, load, next])

    if (!items.length && error) return <ErrorState error={error} onRetry={() => load(1)} />
    if (!items.length && !loading) {
        return (
            <EmptyState title="Bu süzgece uyan yapım yok" action={<Button onClick={onReset}>Süzgeci temizle</Button>}>
                Tür sayısını azaltmayı ya da yıl aralığını genişletmeyi dene.
            </EmptyState>
        )
    }
    return (
        <div aria-busy={loading}>
            <h2 className="sr-only">Sonuçlar</h2>
            <p role="status" className="edge mb-4 min-h-[1.35em]">{page.total > 0 && `${page.total.toLocaleString('tr-TR')} yapım`}</p>
            {view === 'izgara' ? (
                <PosterGrid>
                    {items.map((r, i) => <li key={r.id}><PosterCard item={toCard(r, state.type)} priority={i < 4} /></li>)}
                    {loading && <PosterLis />}
                </PosterGrid>
            ) : (
                <ul className="flex flex-col gap-3">
                    {items.map((r) => <ListRow key={r.id} result={r} type={state.type} />)}
                    {loading && !items.length && Array.from({ length: 6 }, (_, i) => <li key={i} className="skeleton my-3 h-32" />)}
                </ul>
            )}
            <div ref={sentinel} />
            {error ? <ErrorState error={error} onRetry={() => load(next)} className="mt-6" /> : null}
            {more && !error && <Button className="mt-8" busy={loading} onClick={() => load(next)}>Daha fazla göster</Button>}
        </div>
    )
}

const PosterLis = () => <>{Array.from({ length: 6 }, (_, i) => <li key={`s${i}`}><PosterSkeletons count={1} /></li>)}</>

function ListRow({ result: r, type }: { result: Item; type: ExploreState['type'] }) {
    const { data: lib } = useLibrary()
    const item = toCard(r, type)
    return (
        <li className="flex gap-4 rounded-panel bg-sheet p-3 shadow-print sm:p-4">
            <Link href={mediaHref(item)} aria-label={item.title} className="relative w-20 shrink-0 self-start sm:w-24">
                <Poster path={item.posterPath} title={item.title} sizes="96px" />
                {lib?.watchedAt.has(mediaKey(item.type, item.id)) && <WatchedMark className="absolute -bottom-1.5 -right-1.5" />}
            </Link>
            <div className="min-w-0 flex-1">
                <h3 className="text-lg leading-snug"><Link href={mediaHref(item)} className="hover:underline hover:underline-offset-4">{item.title}</Link></h3>
                <p className="edge mt-1">{[item.year ?? 'Tarihi yok', item.score && `TMDB ${formatScore(item.score)}`].filter(Boolean).join(' · ')}</p>
                <p className="mt-2 line-clamp-2 max-w-prose text-[0.9375rem] text-ink-soft">{r.overview || 'Türkçe özet yok.'}</p>
            </div>
            <QuickActions item={item} className="-mr-2.5" />
        </li>
    )
}
