import type { Metadata } from 'next'
import { Compass, House } from 'lucide-react'
import { Notice } from '@/components/city/Notice'
import { ButtonLink } from '@/components/ui/Button'

export const metadata: Metadata = { title: 'Sayfa bulunamadı' }

export default function NotFound() {
    return (
        <Notice
            title="Bu adreste bir şey yok."
            action={
                <>
                    <ButtonLink variant="primary" icon={House} href="/">Bugün’e dön</ButtonLink>
                    <ButtonLink icon={Compass} href="/kesif">Keşfet</ButtonLink>
                </>
            }
        >
            Adres yanlış yazılmış ya da sayfa taşınmış olabilir. Aradığın bir yapımsa üstteki aramayı dene.
        </Notice>
    )
}
