'use client'
import { useEffect, useState } from 'react'
import { Smartphone } from 'lucide-react'
import { Button } from '@/components/ui/Button'

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

/** Tarayıcı kurulumu sunuyorsa düğme çıkar; sunmuyorsa boş söz verilmez. */
export function InstallButton() {
    const [event, setEvent] = useState<InstallEvent | null>(null)
    useEffect(() => {
        const onPrompt = (e: Event) => {
            e.preventDefault()
            setEvent(e as InstallEvent)
        }
        const onInstalled = () => setEvent(null)
        window.addEventListener('beforeinstallprompt', onPrompt)
        window.addEventListener('appinstalled', onInstalled)
        return () => {
            window.removeEventListener('beforeinstallprompt', onPrompt)
            window.removeEventListener('appinstalled', onInstalled)
        }
    }, [])
    if (!event) return null
    return (
        <Button
            icon={Smartphone}
            onClick={async () => {
                await event.prompt()
                await event.userChoice
                setEvent(null)
            }}
        >
            Uygulama olarak kur
        </Button>
    )
}
