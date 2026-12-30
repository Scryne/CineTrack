import type { Metadata } from 'next'
import { Compass, House } from 'lucide-react'
import { ButtonLink } from '@/components/ui/Button'

export const metadata: Metadata = { title: 'Sayfa bulunamadı' }

export default function NotFound() {
    return (
        <div className="page py-16">
            <h1 className="display">Bu karede bir şey yok.</h1>
            <p className="mt-3 max-w-prose text-ink-soft">Adres yanlış yazılmış ya da sayfa taşınmış olabilir. Aradığın bir yapımsa üstteki aramayı dene.</p>
            <div className="mt-6 flex flex-wrap gap-2">
                <ButtonLink variant="primary" icon={House} href="/">Bugün’e dön</ButtonLink>
                <ButtonLink icon={Compass} href="/kesif">Keşfet</ButtonLink>
            </div>
        </div>
    )
}
