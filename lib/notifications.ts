import type { NotificationSettings } from './db'
import { dayKey } from './dates'
import { releaseLabel, type Release } from './schedule'

/**
 * Hatırlatıcı. Sunucudan itme (push) yok; tarayıcı da arka planda zamanlama sunmuyor. Bu yüzden bildirim uygulama
 * açıkken saatinde, kapalıysa o gün ilk açılışta gösterilir. Arayüz bunu açıkça söyler.
 */
const LAST_SHOWN_KEY = 'cinetrack-son-hatirlatma'
const LEGACY_KEYS = ['notification_time', 'notification_scheduled']

export type PermissionState = NotificationPermission | 'unsupported'

export function notificationPermission(): PermissionState {
    if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator)) return 'unsupported'
    return Notification.permission
}

export async function requestNotificationPermission(): Promise<PermissionState> {
    if (notificationPermission() === 'unsupported') return 'unsupported'
    return Notification.requestPermission()
}

/** Şimdi mi gösterilmeli, yoksa kaç ms sonra? Bugün gösterildiyse yarının saatine kadar beklenir. */
export function nextReminder(settings: NotificationSettings, lastShown: string | null, now = new Date()): number {
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), settings.hour, settings.minute)
    if (lastShown === dayKey(now)) at.setDate(at.getDate() + 1)
    return Math.max(0, at.getTime() - now.getTime())
}

export function reminderMessage(today: Release[], waiting: number): { title: string; body: string; url: string } {
    if (today.length > 0) {
        const names = today.slice(0, 3).map((r) => (r.type === 'film' ? r.title : `${r.title} ${releaseLabel(r)}`))
        const rest = today.length - names.length
        return {
            title: today.length === 1 ? 'Bugün çıkıyor' : `Bugün ${today.length} yeni yayın var`,
            body: names.join(', ') + (rest > 0 ? ` ve ${rest} yapım daha` : ''),
            url: '/takvim',
        }
    }
    return {
        title: 'CineTrack',
        body: waiting > 0 ? `Sırada ${waiting} dizin var. Bugün ne izleyeceksin?` : 'Bugün ne izleyeceksin?',
        url: '/',
    }
}

export async function showReminder(message: ReturnType<typeof reminderMessage>): Promise<boolean> {
    if (notificationPermission() !== 'granted') return false
    const registration = await navigator.serviceWorker.ready
    await registration.showNotification(message.title, {
        body: message.body,
        icon: '/icons/icon-192.png',
        badge: '/icons/badge-96.png',
        tag: 'cinetrack-hatirlatma',
        data: { url: message.url },
    })
    return true
}

export function lastReminderDay(): string | null {
    try {
        for (const key of LEGACY_KEYS) localStorage.removeItem(key)
        return localStorage.getItem(LAST_SHOWN_KEY)
    } catch {
        return null
    }
}

export function rememberReminder(now = new Date()) {
    try {
        localStorage.setItem(LAST_SHOWN_KEY, dayKey(now))
    } catch {
        // Depo kapalıysa en kötü ihtimalle aynı gün ikinci kez gösterilir.
    }
}
