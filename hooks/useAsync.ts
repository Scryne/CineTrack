'use client'
import { useCallback, useEffect, useEffectEvent, useState } from 'react'

type State<T> = { key: string; data?: T; error?: unknown }

/**
 * Anahtara bağlı veri yükleme. Anahtar değişince geç gelen eski yanıt atılır (yarış yok); hata saklanır, "sonuç yok"
 * gibi gösterilmez. `key` null ise beklenir.
 */
export function useAsync<T>(key: string | null, load: () => Promise<T>) {
    const [state, setState] = useState<State<T> | null>(null)
    const [attempt, setAttempt] = useState(0)
    const run = useEffectEvent(load)
    const full = key === null ? null : `${key}#${attempt}`

    useEffect(() => {
        if (full === null) return
        let alive = true
        run().then(
            (data) => alive && setState({ key: full, data }),
            (error: unknown) => alive && setState({ key: full, error })
        )
        return () => {
            alive = false
        }
    }, [full])

    const current = state !== null && state.key === full ? state : null
    const reload = useCallback(() => setAttempt((n) => n + 1), [])
    return {
        data: current?.data,
        /** Yeni anahtar yüklenirken bir öncekinin verisi (liste titremesin diye). */
        previous: state?.data,
        error: current?.error,
        loading: full !== null && current === null,
        reload,
    }
}
