'use client'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { IconButton } from './Button'

/** Başlıklı yatay satır. Oklar yalnız gidecek yer varken etkindir. */
export function Row({ title, note, href, hrefLabel = 'Tümü', children }: {
    title: string
    note?: string
    href?: string
    hrefLabel?: string
    children: ReactNode
}) {
    const ref = useRef<HTMLUListElement>(null)
    const [edge, setEdge] = useState({ start: true, end: true })

    const measure = useCallback(() => {
        const el = ref.current
        if (!el) return
        const start = el.scrollLeft <= 4
        const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4
        setEdge((p) => (p.start === start && p.end === end ? p : { start, end }))
    }, [])

    useEffect(() => {
        const el = ref.current
        if (!el) return
        const observer = new ResizeObserver(measure)
        observer.observe(el)
        const mutations = new MutationObserver(measure)
        mutations.observe(el, { childList: true })
        return () => {
            observer.disconnect()
            mutations.disconnect()
        }
    }, [measure])

    const move = (direction: 1 | -1) =>
        ref.current?.scrollBy({ left: direction * ref.current.clientWidth * 0.85, behavior: 'smooth' })

    return (
        <section aria-label={title}>
            <div className="mb-4 flex items-end justify-between gap-4">
                <div className="min-w-0">
                    <h2 className="text-title">{title}</h2>
                    {note && <p className="mt-1 text-sm text-ink-mute">{note}</p>}
                </div>
                <div className="-mb-2 flex shrink-0 items-center">
                    {href && (
                        <Link href={href} className="inline-flex min-h-11 items-center gap-1 px-2 text-sm font-semibold text-ink-soft hover:text-ink">
                            {hrefLabel} <ArrowRight size={16} aria-hidden />
                        </Link>
                    )}
                    {!(edge.start && edge.end) && (
                        <span className="hidden md:flex">
                            <IconButton label="Geri kaydır" icon={ChevronLeft} disabled={edge.start} onClick={() => move(-1)} />
                            <IconButton label="İleri kaydır" icon={ChevronRight} disabled={edge.end} onClick={() => move(1)} />
                        </span>
                    )}
                </div>
            </div>
            <ul ref={ref} onScroll={measure} className="scroller -mx-4 snap-x scroll-px-4 gap-4 px-4 pb-3 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:-mx-1 lg:scroll-px-1 lg:px-1">
                {children}
            </ul>
        </section>
    )
}

export const RowItem = ({ children, className = 'w-[8.5rem] sm:w-[10rem] lg:w-[11.25rem]' }: { children: ReactNode; className?: string }) => (
    <li className={`shrink-0 snap-start ${className}`}>{children}</li>
)
