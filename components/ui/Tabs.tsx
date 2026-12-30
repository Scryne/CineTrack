'use client'
import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface TabItem<T extends string> { value: T; label: string; count?: number }

/** Sekmeler: ok tuşlarıyla gezilir, seçili olanın altında yağlı kalem çizgisi vardır. */
export function Tabs<T extends string>({ items, value, onChange, label, children }: {
    items: TabItem<T>[]
    value: T
    onChange: (value: T) => void
    label: string
    children: ReactNode
}) {
    const id = useId()
    const refs = useRef(new Map<T, HTMLButtonElement>())
    const onKeyDown = (e: KeyboardEvent) => {
        const i = items.findIndex((t) => t.value === value)
        const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: items.length - 1 }[e.key]
        if (next === undefined) return
        e.preventDefault()
        const item = items[(next + items.length) % items.length]
        onChange(item.value)
        refs.current.get(item.value)?.focus()
    }
    return (
        <>
            <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className="scroller gap-6 border-b border-line">
                {items.map((t) => {
                    const active = t.value === value
                    return (
                        <button
                            key={t.value}
                            ref={(el) => {
                                if (el) refs.current.set(t.value, el)
                                else refs.current.delete(t.value)
                            }}
                            type="button"
                            role="tab"
                            id={`${id}-${t.value}`}
                            aria-selected={active}
                            aria-controls={`${id}-panel`}
                            tabIndex={active ? 0 : -1}
                            onClick={() => onChange(t.value)}
                            className={cn(
                                'relative min-h-12 shrink-0 whitespace-nowrap pb-1 font-semibold transition-colors -outline-offset-2',
                                active ? 'text-ink' : 'text-ink-mute hover:text-ink'
                            )}
                        >
                            {t.label}
                            {t.count !== undefined && <span className="ml-1.5 font-medium tabular-nums text-ink-mute">{t.count.toLocaleString('tr-TR')}</span>}
                            {active && <PencilLine />}
                        </button>
                    )
                })}
            </div>
            <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${value}`}>
                {children}
            </div>
        </>
    )
}

export function PencilLine() {
    return (
        <svg aria-hidden viewBox="0 0 100 6" preserveAspectRatio="none" className="pencil-line absolute inset-x-0 bottom-0 h-1.5 w-full text-mark">
            <path d="M1 3.6C18 2 34 4.6 52 3.2S84 2.4 99 3.4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
    )
}

/** Birkaç seçenekten biri (tür, görünüm). */
export function Segmented<T extends string>({ items, value, onChange, label, className }: {
    items: { value: T; label: string }[]
    value: T
    onChange: (value: T) => void
    label: string
    className?: string
}) {
    const name = useId()
    return (
        <fieldset className={cn('flex rounded-control bg-well p-0.5', className)}>
            <legend className="sr-only">{label}</legend>
            {items.map((o) => (
                <label
                    key={o.value}
                    className={cn(
                        'flex h-10 flex-1 cursor-pointer items-center justify-center whitespace-nowrap rounded-[6px] px-3.5 text-sm font-semibold transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink',
                        o.value === value ? 'bg-sheet text-ink shadow-print' : 'text-ink-soft hover:text-ink'
                    )}
                >
                    <input type="radio" name={name} value={o.value} checked={o.value === value} onChange={() => onChange(o.value)} className="sr-only" />
                    {o.label}
                </label>
            ))}
        </fieldset>
    )
}

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            disabled={disabled}
            onClick={() => onChange(!checked)}
            className="flex h-11 w-14 shrink-0 items-center justify-center disabled:opacity-50"
        >
            <span className={cn('flex h-7 w-12 items-center rounded-full p-0.5 transition-colors', checked ? 'bg-ink' : 'bg-ink-mute/60')}>
                <span className={cn('size-6 rounded-full bg-sheet transition-transform', checked && 'translate-x-5')} />
            </span>
        </button>
    )
}
