'use client'
import { useEffect } from 'react'
import { House, RotateCw } from 'lucide-react'
import { logger } from '@/lib/logger'
import { Notice } from '@/components/city/Notice'
import { Button, ButtonLink } from '@/components/ui/Button'

export default function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
    useEffect(() => logger.error('Sayfa çizilemedi', error), [error])
    return (
        <Notice
            role="alert"
            title="Bu sayfa açılamadı."
            action={
                <>
                    <Button variant="primary" icon={RotateCw} onClick={reset}>Yeniden dene</Button>
                    <ButtonLink icon={House} href="/">Bugün’e dön</ButtonLink>
                </>
            }
        >
            Beklenmeyen bir hata oldu. Kayıtların etkilenmedi; yeniden denemek çoğu zaman yeter.
        </Notice>
    )
}
