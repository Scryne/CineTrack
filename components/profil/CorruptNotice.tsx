'use client'
import { useState, useSyncExternalStore } from 'react'
import { Download, Trash2 } from 'lucide-react'
import { isLocalMode } from '@/lib/dataMode'
import { download } from '@/lib/download'
import { corruptLocalData, discardCorruptData, STORE_EVENT } from '@/lib/localClient'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/Button'

/** Okunamayan arşiv silinmez; ham hali burada kullanıcıya verilir. */
export function CorruptNotice({ className }: { className?: string }) {
    const [confirming, setConfirming] = useState(false)
    const raw = useSyncExternalStore(
        (cb) => {
            window.addEventListener(STORE_EVENT, cb)
            return () => window.removeEventListener(STORE_EVENT, cb)
        },
        () => (isLocalMode ? corruptLocalData() : null),
        () => null
    )
    if (raw === null) return null
    return (
        <div role="alert" className={cn('max-w-2xl rounded-panel border border-line bg-sheet p-5', className)}>
            <p className="font-semibold text-warn">Arşivin okunamadı, silinmedi</p>
            <p className="mt-1 text-ink-soft">
                Kayıt dosyası bozulmuş. Ham halini ayırdık; indirip saklayabilirsin. Elinde bir yedek varsa Profil’den geri yükle.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" icon={Download} onClick={() => download(new Blob([raw], { type: 'text/plain' }), 'cinetrack-okunamayan-arsiv.txt')}>
                    Ham dosyayı indir
                </Button>
                <Button size="sm" variant="quiet" icon={Trash2} onClick={() => (confirming ? discardCorruptData() : setConfirming(true))}>
                    {confirming ? 'Evet, ham dosyayı sil' : 'Ham dosyayı sil'}
                </Button>
            </div>
        </div>
    )
}
