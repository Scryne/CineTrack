'use client'
import { useEffect } from 'react'
import { House, RotateCw } from 'lucide-react'
import { logger } from '@/lib/logger'
import { Button, ButtonLink } from '@/components/ui/Button'

export default function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
    useEffect(() => logger.error('Sayfa çizilemedi', error), [error])
    return (
        <div role="alert" className="page py-16">
            <h1 className="display">Bu sayfa açılamadı.</h1>
            <p className="mt-3 max-w-prose text-ink-soft">Beklenmeyen bir hata oldu. Kayıtların etkilenmedi; yeniden denemek çoğu zaman yeter.</p>
            <div className="mt-6 flex flex-wrap gap-2">
                <Button variant="primary" icon={RotateCw} onClick={reset}>Yeniden dene</Button>
                <ButtonLink icon={House} href="/">Bugün’e dön</ButtonLink>
            </div>
        </div>
    )
}
