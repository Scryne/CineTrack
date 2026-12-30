'use client'
import { useSyncExternalStore } from 'react'
import { loadLibrary, type Library } from '@/lib/library'
import { STORE_EVENT } from '@/lib/localClient'

type State = { data: Library | null; error: unknown; loading: boolean }

const INITIAL: State = { data: null, error: null, loading: true }
let state = INITIAL
let sequence = 0
const listeners = new Set<() => void>()

export async function refreshLibrary() {
    const mine = ++sequence
    let next: State
    try {
        next = { data: await loadLibrary(), error: null, loading: false }
    } catch (error) {
        next = { data: state.data, error, loading: false }
    }
    // Üst üste gelen yenilemelerde yalnız sonuncusu geçerlidir.
    if (mine !== sequence) return
    state = next
    listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
    if (listeners.size === 0) {
        window.addEventListener(STORE_EVENT, refreshLibrary)
        // Başka sekmede yapılan işaret burada da görünür.
        window.addEventListener('storage', refreshLibrary)
        void refreshLibrary()
    }
    listeners.add(listener)
    return () => {
        listeners.delete(listener)
        if (listeners.size === 0) {
            window.removeEventListener(STORE_EVENT, refreshLibrary)
            window.removeEventListener('storage', refreshLibrary)
        }
    }
}

/** Arşivin canlı hali: her yazımdan sonra kendini yeniler, bütün ekranlar aynı veriyi görür. */
export function useLibrary(): State & { reload: () => void } {
    const current = useSyncExternalStore(
        subscribe,
        () => state,
        () => INITIAL
    )
    return { ...current, reload: refreshLibrary }
}
