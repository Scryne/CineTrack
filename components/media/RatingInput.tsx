'use client'
import { useState } from 'react'
import type { MediaRef } from '@/types'
import { setRating } from '@/lib/actions'
import { mediaKey } from '@/lib/library'
import { useLibrary } from '@/hooks/useLibrary'
import { cn } from '@/lib/utils'
import { RatingMark } from './Marks'

const VALUES = Array.from({ length: 10 }, (_, i) => i + 1)

/** 1–10 arası puan. Seçili puan elle daire içine alınır; yeniden seçmek kaldırır. */
export function RatingInput({ item, label = 'Puanım' }: { item: MediaRef; label?: string }) {
    const { data: lib } = useLibrary()
    const [busy, setBusy] = useState(false)
    const value = lib?.rating.get(mediaKey(item.type, item.id))
    const choose = async (v: number | null) => {
        if (!lib) return
        setBusy(true)
        await setRating(item, v, lib)
        setBusy(false)
    }
    return (
        <div role="group" aria-label={`${label}: ${item.title}`} className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold">{label}</span>
            <span className="grid grid-cols-10 sm:flex">
                {VALUES.map((v) => (
                    <button
                        key={v}
                        type="button"
                        disabled={!lib || busy}
                        aria-pressed={value === v}
                        aria-label={`${v} puan`}
                        onClick={() => choose(value === v ? null : v)}
                        className={cn(
                            'flex h-11 w-8 items-center justify-center rounded-control font-semibold tabular-nums transition-colors sm:w-9',
                            value === v ? '' : 'text-ink-mute hover:bg-well hover:text-ink'
                        )}
                    >
                        {value === v ? <RatingMark value={v} className="h-8 min-w-9" /> : v}
                    </button>
                ))}
            </span>
            {value !== undefined && (
                <button type="button" disabled={busy} onClick={() => choose(null)} className="min-h-11 text-sm font-semibold text-ink-soft underline underline-offset-4 hover:text-ink">
                    Puanı kaldır
                </button>
            )}
        </div>
    )
}
