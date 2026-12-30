'use client'
import { useState } from 'react'
import { getNotificationSettings, type NotificationSettings } from '@/lib/db'
import { saveReminder } from '@/lib/actions'
import { notificationPermission, requestNotificationPermission, type PermissionState } from '@/lib/notifications'
import { useAsync } from '@/hooks/useAsync'
import { Switch } from '@/components/ui/Tabs'

const pad = (n: number) => String(n).padStart(2, '0')

/** Hatırlatıcı ayarı: takvimde ve profilde aynı kayıt. */
export function ReminderSettings() {
    const { data, error } = useAsync('hatirlatici', getNotificationSettings)
    const [changed, setChanged] = useState<NotificationSettings | null>(null)
    const [permission, setPermission] = useState<PermissionState | null>(null)
    const settings = changed ?? data
    const state = permission ?? notificationPermission()

    if (error) return <p role="alert" className="text-warn">Hatırlatıcı ayarı okunamadı. Sayfayı yenileyip yeniden dene.</p>
    if (!settings) return <div className="skeleton h-24" />

    const on = settings.enabled && state === 'granted'
    const save = async (next: NotificationSettings) => {
        setChanged(next)
        if (!(await saveReminder(next))) setChanged(settings)
    }
    const toggle = async (enable: boolean) => {
        if (enable) {
            const result = await requestNotificationPermission()
            setPermission(result)
            if (result !== 'granted') return
        }
        await save({ ...settings, enabled: enable })
    }

    return (
        <div>
            <div className="flex items-center justify-between gap-4">
                <div>
                    <p className="font-semibold">Günlük hatırlatıcı</p>
                    <p className="text-[0.9375rem] text-ink-soft">O gün çıkan bölümleri ve filmleri adıyla söyler.</p>
                </div>
                <Switch label="Günlük hatırlatıcı" checked={on} onChange={toggle} disabled={state === 'unsupported'} />
            </div>
            <label className="mt-3 flex items-center justify-between gap-4">
                <span className={on ? 'font-semibold' : 'font-semibold text-ink-mute'}>Saat</span>
                <input
                    type="time"
                    disabled={!on}
                    value={`${pad(settings.hour)}:${pad(settings.minute)}`}
                    onChange={(e) => {
                        const [hour, minute] = e.target.value.split(':').map(Number)
                        if (Number.isInteger(hour) && Number.isInteger(minute)) void save({ ...settings, hour, minute })
                    }}
                    className="field w-32 tabular-nums disabled:opacity-50"
                />
            </label>
            <p role="status" className="mt-3 text-sm text-ink-mute">
                {state === 'denied'
                    ? 'Bildirim izni kapalı. Adres çubuğundaki site ayarlarından bildirimlere izin verip yeniden dene.'
                    : state === 'unsupported'
                      ? 'Bu tarayıcı bildirimi desteklemiyor.'
                      : 'CineTrack açıkken saatinde gelir. O saatte kapalıysa, gün içinde ilk açtığında gösterilir.'}
            </p>
        </div>
    )
}
