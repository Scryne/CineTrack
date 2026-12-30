'use client'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { getWatchProgress, saveWatchProgress, type WatchProgress } from '@/lib/db'
import { logger } from '@/lib/logger'

const TICK_SECONDS = 10
/** Oynatıcı yüklüyken bu kadar görünür izlemeden sonra bölüm izlendi sayılır. */
export const AUTO_MARK_SECONDS = 5 * 60

type Session = Omit<WatchProgress, 'updatedAt' | 'timeSpentSeconds'>

/**
 * Açılan yapımı geçmişe yazar ve sayfa görünürken geçen süreyi biriktirir. `before`: daha önce açık kalan saniye
 * (yalnız aynı bölüm için).
 */
export function useWatchSession(session: Session | null, playing: boolean, onAutoMark?: () => void) {
    const [before, setBefore] = useState(0)
    const spent = useRef<number | null>(null)
    const visible = useRef(0)
    const key = session ? `${session.type}:${session.tmdbId}:${session.season}:${session.episode}` : null

    const save = useEffectEvent(async () => {
        if (!session || spent.current === null) return
        await saveWatchProgress({ ...session, timeSpentSeconds: spent.current, updatedAt: new Date().toISOString() })
    })
    const open = useEffectEvent(async () => {
        if (!session) return
        const old = await getWatchProgress(session.tmdbId, session.type)
        const same = old && old.season === session.season && old.episode === session.episode
        spent.current ??= (same && old.timeSpentSeconds) || 0
        setBefore(spent.current)
        await save()
    })
    const tick = useEffectEvent(async () => {
        if (document.hidden || spent.current === null) return
        spent.current += TICK_SECONDS
        await save()
        if (!playing) return
        const was = visible.current
        visible.current += TICK_SECONDS
        if (was < AUTO_MARK_SECONDS && visible.current >= AUTO_MARK_SECONDS) onAutoMark?.()
    })

    useEffect(() => {
        if (key === null) return
        const report = (e: unknown) => logger.error('İzleme kaydı yazılamadı', e)
        open().catch(report)
        const timer = setInterval(() => tick().catch(report), TICK_SECONDS * 1000)
        return () => clearInterval(timer)
    }, [key])

    return before
}
