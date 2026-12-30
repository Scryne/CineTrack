'use client'
import { useSearchParams } from 'next/navigation'
import { useCallback } from 'react'

/** Süzgeç ve sekme adreste durur: yenileyince ve geri gelince kaybolmaz, bağlantı paylaşılabilir. */
export function useQuery() {
    const params = useSearchParams()
    const update = useCallback((changes: Record<string, string | null>) => {
        const next = new URLSearchParams(window.location.search)
        for (const [k, v] of Object.entries(changes)) {
            if (v) next.set(k, v)
            else next.delete(k)
        }
        const text = next.toString()
        window.history.replaceState(null, '', text ? `?${text}` : window.location.pathname)
    }, [])
    return { params, update }
}

export const oneOf = <T extends string>(value: string | null, options: readonly T[], fallback: T): T =>
    options.includes(value as T) ? (value as T) : fallback
