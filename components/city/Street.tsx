'use client'
import { memo, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { keepOrder, nextWindow, planBuilding, type Plan } from '@/lib/city'
import type { Library } from '@/lib/library'
import type { TrackedSeries } from '@/hooks/useTracked'
import { cn } from '@/lib/utils'
import { IconButton } from '@/components/ui/Button'
import { Building } from './Building'

/** Binanın sözle anlatımı: ekran okuyucu şehri resim değil, liste olarak okur. */
export function describeBuilding({ detail, progress: p }: TrackedSeries, next: ReturnType<typeof nextWindow>): string {
    const parts = [`${p.seasons.length} sezon`, p.watched ? `${p.total} bölümün ${p.watched} tanesi izlendi` : `${p.total} bölüm, hiçbiri izlenmedi`]
    if (next) parts.push(`sırada ${next.season}. sezon ${next.index + 1 + (p.seasons.find((s) => s.seasonNumber === next.season)?.offset ?? 0)}. bölüm`)
    return `${detail.name}: ${parts.join(', ')}`
}

const Plot = memo(function Plot({ item, plan, next, spill, selected, focusable, onSelect }: {
    item: TrackedSeries
    plan: Plan
    next: ReturnType<typeof nextWindow>
    spill: number
    selected: boolean
    focusable: boolean
    onSelect: (id: string) => void
}) {
    // Az önce işaretlenen bölümün penceresi yanar: bir önceki ilerlemeyle fark alınır.
    const [known, setKnown] = useState(item.progress)
    const [spark, setSpark] = useState<{ season: number; index: number; key: string } | null>(null)
    if (known !== item.progress) {
        setKnown(item.progress)
        for (const s of item.progress.seasons) {
            const before = known.seasons.find((k) => k.seasonNumber === s.seasonNumber)?.marks
            const index = before ? s.marks.findLastIndex((m, i) => m === 'seen' && before[i] !== 'seen') : -1
            if (index >= 0) setSpark({ season: s.seasonNumber, index, key: `${s.seasonNumber}-${index}-${item.progress.watched}` })
        }
    }
    const at = spark && plan.at(spark.season, spark.index)
    return (
        <li className="parsel" style={{ containIntrinsicSize: `${plan.width + 40}px ${plan.height + 90}px` }}>
            <button
                type="button"
                data-id={item.id}
                tabIndex={focusable ? 0 : -1}
                aria-pressed={selected}
                aria-label={describeBuilding(item, next)}
                onClick={() => onSelect(item.id)}
            >
                <Building id={item.id} plan={plan} next={next && plan.at(next.season, next.index)} spark={at && spark ? { ...at, key: spark.key } : null} spill={spill} />
                <span className="tabela">{item.detail.name}</span>
            </button>
        </li>
    )
})

/**
 * Sokak: gerçek dizilerden bir bina sırası. Tek satırda kayar (`wrap` değilse) ya da mahalle olarak alt alta dizilir.
 * Tek sekme durağıdır; içinde ok tuşları, Home ve End ile gezilir.
 */
export function Street({ items, lib, selected, onSelect, height, wrap = false, label }: {
    items: TrackedSeries[]
    lib: Library
    selected: string | null
    onSelect: (id: string) => void
    height: number
    wrap?: boolean
    label: string
}) {
    const ref = useRef<HTMLUListElement>(null)
    const [order, setOrder] = useState<string[]>([])
    const ids = items.map((i) => i.id)
    const kept = wrap ? ids : keepOrder(order, ids)
    const sequence = kept.join()
    if (!wrap && sequence !== order.join()) setOrder(kept)

    const rows = useMemo(() => {
        const byId = new Map(items.map((i) => [i.id, i]))
        return sequence.split(',').filter(Boolean).map((id) => {
            const item = byId.get(id)!
            const resume = lib.progress.find((p) => p.type === 'dizi' && p.tmdbId === id)
            return { item, plan: planBuilding(id, item.progress.seasons, height), next: nextWindow(item.progress, resume) }
        })
    }, [items, lib.progress, height, sequence])
    const current = rows.some((r) => r.item.id === selected) ? selected : rows[0]?.item.id

    const [edge, setEdge] = useState({ start: true, end: true })
    useEffect(() => {
        const el = ref.current
        if (!el || wrap) return
        const measure = () => {
            const next = { start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 }
            setEdge((p) => (p.start === next.start && p.end === next.end ? p : next))
        }
        measure()
        const observer = new ResizeObserver(measure)
        observer.observe(el)
        el.addEventListener('scroll', measure, { passive: true })
        return () => {
            observer.disconnect()
            el.removeEventListener('scroll', measure)
        }
    }, [rows, wrap])

    const onKeyDown = (e: KeyboardEvent) => {
        const at = rows.findIndex((r) => r.item.id === current)
        const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: rows.length - 1 }[e.key]
        if (to === undefined || !rows[to]) return
        e.preventDefault()
        onSelect(rows[to].item.id)
        ref.current?.querySelector<HTMLElement>(`[data-id="${rows[to].item.id}"]`)?.focus()
    }
    const move = (n: 1 | -1) => ref.current?.scrollBy({ left: n * ref.current.clientWidth * 0.8, behavior: 'smooth' })

    return (
        <div className={cn('sokak', wrap && 'mahalle')} style={wrap ? ({ '--sira': `${Math.round(height * 1.16) + 132}px` } as CSSProperties) : undefined}>
            <ul ref={ref} aria-label={`${label}. Ok tuşlarıyla gezilir.`} onKeyDown={onKeyDown}>
                {rows.map(({ item, plan, next }, i) => {
                    const neighbour = rows[i + 1]?.plan
                    return (
                        <Plot
                            key={item.id}
                            item={item}
                            plan={plan}
                            next={next}
                            spill={neighbour && neighbour.height > plan.height * 0.4 ? (neighbour.counts.seen / neighbour.total) * 0.7 : 0}
                            selected={item.id === selected}
                            focusable={item.id === current}
                            onSelect={onSelect}
                        />
                    )
                })}
            </ul>
            {!wrap && !(edge.start && edge.end) && (
                <div className="sokak-oklar">
                    <IconButton label="Sokakta geri" icon={ChevronLeft} disabled={edge.start} onClick={() => move(-1)} className="size-11" />
                    <IconButton label="Sokakta ileri" icon={ChevronRight} disabled={edge.end} onClick={() => move(1)} className="size-11" />
                </div>
            )}
        </div>
    )
}
