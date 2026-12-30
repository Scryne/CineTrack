'use client'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Search, X } from 'lucide-react'
import { searchMulti } from '@/lib/tmdb'
import { useAsync } from '@/hooks/useAsync'
import { useLibrary } from '@/hooks/useLibrary'
import { yearOf } from '@/lib/dates'
import { mediaKey } from '@/lib/library'
import { ErrorState } from '@/components/ui/Feedback'
import { IconButton } from '@/components/ui/Button'
import { Poster } from '@/components/media/Poster'
import { formatScore, WatchedMark } from '@/components/media/Marks'
import { useLayoutEffect } from 'react'
import { cn } from '@/lib/utils'

const DEPARTMENTS: Record<string, string> = { Acting: 'Oyuncu', Directing: 'Yönetmen', Writing: 'Senarist', Production: 'Yapımcı' }

export function SearchDialog({ onClose }: { onClose: () => void }) {
    const router = useRouter()
    const ref = useRef<HTMLDialogElement>(null)
    const listRef = useRef<HTMLUListElement>(null)
    const { data: lib } = useLibrary()
    const [text, setText] = useState('')
    const [query, setQuery] = useState('')
    const [active, setActive] = useState(0)

    useLayoutEffect(() => {
        const dialog = ref.current
        dialog?.showModal()
        return () => dialog?.close()
    }, [])

    useEffect(() => {
        const timer = setTimeout(() => {
            setQuery(text.trim())
            setActive(0)
        }, 250)
        return () => clearTimeout(timer)
    }, [text])

    const { data, previous, error, loading, reload } = useAsync(query.length >= 2 ? `ara:${query}` : null, () => searchMulti(query))
    const results = query.length >= 2 && !error ? (data ?? previous ?? []).slice(0, 12) : []
    const items = results.map((r) => {
        const person = r.media_type === 'person'
        const type = r.media_type === 'movie' ? ('film' as const) : ('dizi' as const)
        return {
            key: `${r.media_type}-${r.id}`,
            href: person ? `/oyuncu/${r.id}` : `/${type}/${r.id}`,
            title: r.title ?? r.name ?? '',
            image: person ? r.profile_path : r.poster_path,
            meta: person
                ? DEPARTMENTS[r.known_for_department ?? ''] ?? 'Kişi'
                : [type === 'film' ? 'Film' : 'Dizi', yearOf(r.release_date ?? r.first_air_date), r.vote_average ? formatScore(r.vote_average) : null].filter(Boolean).join(' · '),
            watched: !person && lib?.watchedAt.has(mediaKey(type, r.id)),
        }
    })

    const go = (href: string) => {
        onClose()
        router.push(href)
    }
    const onKeyDown = (e: KeyboardEvent) => {
        // Arama kutusunda Esc önce metni siler; burada tek basış pencereyi kapatır.
        if (e.key === 'Escape') {
            e.preventDefault()
            return onClose()
        }
        if (!items.length) return
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            const next = (active + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
            setActive(next)
            listRef.current?.children[next]?.scrollIntoView({ block: 'nearest' })
        } else if (e.key === 'Enter' && !loading) {
            e.preventDefault()
            go(items[active].href)
        }
    }

    return (
        <dialog
            ref={ref}
            aria-label="Film, dizi ya da kişi ara"
            onCancel={(e) => {
                e.preventDefault()
                onClose()
            }}
            onClick={(e) => e.target === ref.current && onClose()}
            className="mx-auto mt-[8dvh] w-[calc(100vw-1.5rem)] max-w-xl overflow-hidden rounded-panel bg-sheet p-0 text-ink shadow-window"
        >
            <div className="flex items-center gap-2 border-b border-line px-4">
                <Search size={20} aria-hidden className="shrink-0 text-ink-mute" />
                <input
                    autoFocus
                    type="search"
                    role="combobox"
                    aria-expanded={items.length > 0}
                    aria-controls="arama-sonuclari"
                    aria-activedescendant={items.length ? `ara-${active}` : undefined}
                    aria-label="Film, dizi ya da kişi ara"
                    placeholder="Film, dizi ya da kişi ara"
                    maxLength={120}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={onKeyDown}
                    className="h-14 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-ink-mute [&::-webkit-search-cancel-button]:hidden"
                />
                <IconButton label="Aramayı kapat" icon={X} onClick={onClose} className="-mr-2" />
            </div>
            <div className="max-h-[60dvh] overflow-y-auto overscroll-contain" aria-busy={loading}>
                {error ? (
                    <ErrorState error={error} onRetry={reload} className="m-4" />
                ) : query.length < 2 ? (
                    <p className="px-4 py-6 text-ink-soft">En az iki harf yaz. Sonuçlar arasında ok tuşlarıyla gezip Enter’la açabilirsin.</p>
                ) : loading && !items.length ? (
                    <p role="status" className="px-4 py-6 text-ink-soft">Aranıyor…</p>
                ) : !items.length ? (
                    <p role="status" className="px-4 py-6 text-ink-soft">“{query}” için sonuç yok. Özgün adıyla ya da daha kısa yazmayı dene.</p>
                ) : (
                    <ul ref={listRef} id="arama-sonuclari" role="listbox" aria-label="Arama sonuçları" className={cn('p-2', loading && 'opacity-60')}>
                        {items.map((item, i) => (
                            <li
                                key={item.key}
                                id={`ara-${i}`}
                                role="option"
                                aria-selected={i === active}
                                onClick={() => go(item.href)}
                                onMouseMove={() => i !== active && setActive(i)}
                                className={cn('flex cursor-pointer items-center gap-3 rounded-control p-2', i === active && 'bg-well')}
                            >
                                <Poster path={item.image} title="" sizes="44px" className="w-11 shrink-0" />
                                <span className="min-w-0 flex-1">
                                    <span className="line-clamp-2 font-semibold leading-snug">{item.title}</span>
                                    <span className="edge">{item.meta}</span>
                                </span>
                                {item.watched && <WatchedMark />}
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </dialog>
    )
}
