'use client'
import Link from 'next/link'
import { useState } from 'react'
import { Bookmark, Check, Play } from 'lucide-react'
import type { MediaRef } from '@/types'
import { toggleWatched, toggleWatchlist } from '@/lib/actions'
import { mediaHref, toCard, type CardItem } from '@/lib/cards'
import { mediaKey } from '@/lib/library'
import { useLibrary } from '@/hooks/useLibrary'
import { cn } from '@/lib/utils'
import { IconButton } from '@/components/ui/Button'
import { Poster } from './Poster'
import { formatScore, RatingMark, WatchedMark } from './Marks'

export { mediaHref, toCard, type CardItem }

/** Listeye ekle ve izledim: kartta hep görünür, dokunmatikte de aynı. */
export function QuickActions({ item, className = '-ml-2.5' }: { item: MediaRef; className?: string }) {
    const { data: lib } = useLibrary()
    const [busy, setBusy] = useState(false)
    const key = mediaKey(item.type, item.id)
    const listed = lib?.inList.has(key) ?? false
    const watched = lib?.watchedAt.has(key) ?? false
    const run = async (action: () => Promise<unknown>) => {
        setBusy(true)
        await action()
        setBusy(false)
    }
    return (
        <span className={cn("flex shrink-0", className)}>
            <IconButton
                icon={Bookmark}
                label={listed ? `${item.title}: listeden çıkar` : `${item.title}: listeme ekle`}
                aria-pressed={listed}
                active={listed}
                fill
                disabled={!lib || busy}
                onClick={() => lib && run(() => toggleWatchlist(item, lib))}
            />
            <IconButton
                icon={Check}
                label={watched ? `${item.title}: izlendi işaretini kaldır` : `${item.title}: izledim`}
                aria-pressed={watched}
                active={watched}
                disabled={!lib || busy}
                onClick={() => lib && run(() => toggleWatched(item, lib))}
            />
        </span>
    )
}

export function PosterCard({ item, note, sizes = '(min-width: 1024px) 205px, (min-width: 640px) 24vw, 46vw', priority, showType = false, play = false }: {
    item: CardItem
    note?: string
    sizes?: string
    priority?: boolean
    showType?: boolean
    /** Oynatıcıya doğrudan bağlantı (kişi sayfası). */
    play?: boolean
}) {
    const { data: lib } = useLibrary()
    const key = mediaKey(item.type, item.id)
    const watched = lib?.watchedAt.has(key)
    const rating = lib?.rating.get(key)
    const meta = [item.year, showType && (item.type === 'film' ? 'Film' : 'Dizi'), item.score && `TMDB ${formatScore(item.score)}`].filter(Boolean).join(' · ')
    return (
        <article className="group relative">
            <Link href={mediaHref(item)} className="block rounded-frame">
                <span className="relative block transition-transform duration-200 ease-out group-hover:-translate-y-1">
                    <Poster path={item.posterPath} title={item.title} sizes={sizes} priority={priority} className="group-hover:shadow-lift" />
                    {watched && <WatchedMark className="absolute -bottom-1.5 -right-1.5" />}
                </span>
                <h3 className="mt-3 line-clamp-2 text-[0.9375rem] leading-snug [overflow-wrap:anywhere]">{item.title}</h3>
            </Link>
            <p className="edge mt-0.5 line-clamp-2 min-h-[1.35em]">{note ?? meta}</p>
            <div className="flex h-11 items-center justify-between">
                <span className="flex">
                    <QuickActions item={item} />
                    {play && (
                        <Link href={item.type === 'film' ? `/izle/film/${item.id}` : `/izle/dizi/${item.id}/1/1`} aria-label={`${item.title}: izle`} title="İzle" className="inline-flex size-11 shrink-0 items-center justify-center rounded-control text-ink-mute transition-colors hover:bg-well hover:text-ink">
                            <Play size={18} aria-hidden />
                        </Link>
                    )}
                </span>
                {rating && <RatingMark value={rating} />}
            </div>
        </article>
    )
}

export const PosterGrid = ({ children }: { children: React.ReactNode }) => (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] lg:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] lg:gap-x-5">{children}</ul>
)
