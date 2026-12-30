'use client'
import { useCallback, useEffect, useState } from 'react'
import SOURCES, { checkSourceAvailability, isSourceBlocked } from '@/lib/sources'
import { notify } from '@/components/ui/notify'

// Bölüm değişince seçilen kaynak korunur.
let preferred = 0

export function useSources() {
    const [index, setIndex] = useState(preferred)
    const [attempt, setAttempt] = useState(0)
    const [allFailed, setAllFailed] = useState(false)
    const [unavailable, setUnavailable] = useState<Set<string>>(new Set())

    useEffect(() => {
        let alive = true
        void Promise.all(SOURCES.map(async (s) => ((await checkSourceAvailability(s.id)) ? null : s.id))).then((ids) => {
            if (alive) setUnavailable(new Set(ids.filter((id): id is string => id !== null)))
        })
        return () => {
            alive = false
        }
    }, [index])

    const choose = useCallback((i: number) => {
        preferred = i
        setIndex(i)
        setAllFailed(false)
        setAttempt((n) => n + 1)
    }, [])

    /** Bu kaynak açılmadı: sıradakine bir kez geçer; kalmadıysa bunu söyler. */
    const next = useCallback(() => {
        const target = SOURCES.findIndex((s, i) => i > index && !isSourceBlocked(s.id))
        if (target === -1) return setAllFailed(true)
        notify(`${SOURCES[target].name} deneniyor`)
        choose(target)
    }, [index, choose])

    return { index, attempt, allFailed, unavailable, choose, next }
}
