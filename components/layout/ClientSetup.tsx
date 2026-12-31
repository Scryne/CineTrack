'use client'
import { useEffect } from 'react'
import { Toaster } from 'react-hot-toast'
import { getNotificationSettings } from '@/lib/db'
import { dayKey } from '@/lib/dates'
import { STORE_EVENT } from '@/lib/localClient'
import { loadLibrary, trackedSeriesIds } from '@/lib/library'
import { logger } from '@/lib/logger'
import { syncBar } from './theme'
import { lastReminderDay, nextReminder, notificationPermission, rememberReminder, reminderMessage, showReminder } from '@/lib/notifications'
import { WhenDialog } from './WhenDialog'
import { seriesProgress } from '@/lib/progress'
import { loadReleases, loadSeriesDetails } from '@/lib/schedule'

async function remind() {
    const lib = await loadLibrary()
    const { series } = await loadSeriesDetails(trackedSeriesIds(lib))
    const { releases } = await loadReleases(series, lib.watchlist.filter((i) => i.type === 'film').map((i) => i.id))
    const waiting = series.filter((s) => {
        const p = seriesProgress(s, lib.episodesBySeries.get(String(s.id)) ?? [])
        return p.watched > 0 && p.remaining > 0
    }).length
    const today = dayKey(new Date())
    if (await showReminder(reminderMessage(releases.filter((r) => r.day === today), waiting))) rememberReminder()
}

export function ClientSetup() {
    useEffect(() => syncBar(), [])

    useEffect(() => {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('/sw.js').catch((e) => logger.error('Service worker kaydedilemedi', e))
        }
        // Yeni sürüm yayınlanınca açık sekmenin eski parçaları 404 olur; sayfa bir kez yenilenir.
        const onError = (e: ErrorEvent | PromiseRejectionEvent) => {
            const message = String('reason' in e ? e.reason?.message ?? '' : e.message)
            if (!/Loading chunk .* failed|dynamically imported module/i.test(message)) return
            if (sessionStorage.getItem('cinetrack-yenilendi')) return
            sessionStorage.setItem('cinetrack-yenilendi', '1')
            window.location.reload()
        }
        window.addEventListener('error', onError)
        window.addEventListener('unhandledrejection', onError)
        return () => {
            window.removeEventListener('error', onError)
            window.removeEventListener('unhandledrejection', onError)
        }
    }, [])

    useEffect(() => {
        let timer: ReturnType<typeof setTimeout> | undefined
        let alive = true
        const schedule = async () => {
            clearTimeout(timer)
            if (notificationPermission() !== 'granted') return
            const settings = await getNotificationSettings().catch(() => null)
            if (!alive || !settings?.enabled) return
            clearTimeout(timer)
            timer = setTimeout(async () => {
                await remind().catch((e) => logger.error('Hatırlatıcı gösterilemedi', e))
                // Gösterilemediyse sık sık değil, bir saat sonra yeniden denenir.
                if (alive) timer = setTimeout(schedule, 60 * 60 * 1000)
            }, Math.max(3000, nextReminder(settings, lastReminderDay())))
        }
        void schedule()
        window.addEventListener(STORE_EVENT, schedule)
        return () => {
            alive = false
            clearTimeout(timer)
            window.removeEventListener(STORE_EVENT, schedule)
        }
    }, [])

    return (
        <>
        <WhenDialog />
        <Toaster
            position="bottom-center"
            containerClassName="toaster"
            toastOptions={{
                style: { background: 'rgb(var(--ink))', color: 'rgb(var(--sheet))', borderRadius: 14, padding: '10px 16px', fontWeight: 600, maxWidth: 'min(92vw, 30rem)', fontSize: 15 },
            }}
        />
        </>
    )
}
