'use client'
import { useEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { download } from '@/lib/download'
import { logger } from '@/lib/logger'
import { CARD, drawShareCard, type ShareCardData } from '@/lib/shareCard'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { notifyError } from '@/components/ui/notify'

/** Paylaşım kartı: önizleme ile inen dosya aynı tuvaldir. */
export function ShareCard({ title, fileName, data, onClose }: { title: string; fileName: string; data: ShareCardData; onClose: () => void }) {
    const canvas = useRef<HTMLCanvasElement>(null)
    const [state, setState] = useState<'drawing' | 'ready' | 'failed'>('drawing')

    useEffect(() => {
        let alive = true
        if (canvas.current) {
            drawShareCard(canvas.current, data).then(
                () => alive && setState('ready'),
                (e: unknown) => {
                    logger.error('Paylaşım kartı çizilemedi', e)
                    if (alive) setState('failed')
                }
            )
        }
        return () => {
            alive = false
        }
    }, [data])

    const save = () =>
        canvas.current?.toBlob((blob) => (blob ? download(blob, fileName) : notifyError('Görsel oluşturulamadı. Yeniden dene.')), 'image/png')

    return (
        <Dialog
            title={title}
            description="Görsel yalnız indirildiğinde oluşur; hiçbir yere gönderilmez."
            onClose={onClose}
            footer={<Button variant="primary" icon={Download} busy={state === 'drawing'} disabled={state === 'failed'} onClick={save}>PNG indir</Button>}
        >
            {state === 'failed' && <p role="alert" className="mb-3 text-warn">Kart çizilemedi. Pencereyi kapatıp yeniden dene.</p>}
            <canvas
                ref={canvas}
                width={CARD.width}
                height={CARD.height}
                role="img"
                aria-label={`${data.heading}. ${data.stats.map((s) => `${s.value} ${s.label}`).join(', ')}`}
                className="w-full rounded-frame border border-line"
            />
        </Dialog>
    )
}
