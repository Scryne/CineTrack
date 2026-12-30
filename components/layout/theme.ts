'use client'
import { useSyncExternalStore } from 'react'

export type Theme = 'system' | 'light' | 'dark'
export const THEME_KEY = 'cinetrack-isik'
const EVENT = 'cinetrack:isik'

/** Boyamadan önce çalışır: kayıtlı seçim uygulanır, sayfa yanlış ışıkla parlamaz. */
export const THEME_SCRIPT = `try{var t=localStorage.getItem('${THEME_KEY}');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`

const read = (): Theme => {
    const t = document.documentElement.dataset.theme
    return t === 'light' || t === 'dark' ? t : 'system'
}

export function setTheme(theme: Theme) {
    if (theme === 'system') delete document.documentElement.dataset.theme
    else document.documentElement.dataset.theme = theme
    try {
        if (theme === 'system') localStorage.removeItem(THEME_KEY)
        else localStorage.setItem(THEME_KEY, theme)
    } catch {
        // Depo kapalıysa seçim yalnız bu sayfada geçerlidir.
    }
    window.dispatchEvent(new Event(EVENT))
}

export const useTheme = () =>
    useSyncExternalStore(
        (cb) => {
            window.addEventListener(EVENT, cb)
            return () => window.removeEventListener(EVENT, cb)
        },
        read,
        () => 'system' as Theme
    )
