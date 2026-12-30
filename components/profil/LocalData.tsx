'use client'
import { useRef, useState } from 'react'
import { Download, Trash2, Upload } from 'lucide-react'
import { MAX_BACKUP_BYTES, mergeTables, parseBackup, type BackupResult } from '@/lib/backup'
import { dayKey } from '@/lib/dates'
import { download } from '@/lib/download'
import { clearLocalData, exportLocalData, replaceLocalData } from '@/lib/localClient'
import { logger } from '@/lib/logger'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { notify, notifyError } from '@/components/ui/notify'

const LABELS: [string, string][] = [
    ['watchlist', 'izleme listesinde yapım'],
    ['watched', 'izlenen yapım'],
    ['episodes', 'izlenen bölüm'],
    ['ratings', 'puan'],
    ['custom_lists', 'özel liste'],
    ['tags', 'etiket'],
    ['watch_progress', 'oynatıcı geçmişi kaydı'],
]

type Good = Extract<BackupResult, { ok: true }>

/** Yerel modda hesap yoktur; yedek, geri yükleme ve silme kullanıcının elindedir. */
export function LocalData() {
    const input = useRef<HTMLInputElement>(null)
    const [pending, setPending] = useState<Good | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [wiping, setWiping] = useState(false)

    const exportNow = () => {
        try {
            download(new Blob([JSON.stringify(exportLocalData(), null, 2)], { type: 'application/json' }), `cinetrack-yedek-${dayKey(new Date())}.json`)
        } catch (e) {
            logger.error('Yedek hazırlanamadı', e)
            notifyError('Yedek hazırlanamadı: tarayıcı deposu okunamıyor.')
        }
    }

    const read = async (file: File | undefined) => {
        setError(null)
        if (!file) return
        if (file.size > MAX_BACKUP_BYTES) return setError('Dosya çok büyük. CineTrack yedeği 10 MB’ı geçmez.')
        try {
            const result = parseBackup(await file.text())
            if (result.ok) setPending(result)
            else setError(result.reason)
        } catch {
            setError('Dosya okunamadı. Yeniden seçmeyi dene.')
        }
    }

    const replace = (next: ReturnType<typeof exportLocalData>, message: string) => {
        try {
            const before = exportLocalData()
            replaceLocalData(next)
            notify(message, async () => replaceLocalData(before))
        } catch (e) {
            logger.error('Yerel veri yazılamadı', e)
            notifyError('Kaydedilemedi: tarayıcı deposu dolu ya da kapalı. Arşivin değişmedi.')
        }
    }

    return (
        <section id="veri" aria-labelledby="veri-baslik">
            <h2 id="veri-baslik" className="text-title">Verilerin</h2>
            <p className="mt-2 max-w-prose text-ink-soft">
                Hesap yok: listelerin, puanların ve işaretlerin yalnız bu tarayıcıda durur. Site verisini temizlersen silinir; ara sıra yedek al.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
                <Button icon={Download} onClick={exportNow}>Yedek indir</Button>
                <Button icon={Upload} onClick={() => input.current?.click()}>Yedekten geri yükle</Button>
                <Button variant="quiet" icon={Trash2} onClick={() => setWiping(true)}>Bütün verileri sil</Button>
            </div>
            <input
                ref={input}
                type="file"
                accept=".json,application/json"
                aria-label="Yedek dosyası"
                hidden
                onChange={(e) => {
                    void read(e.target.files?.[0])
                    e.target.value = ''
                }}
            />
            {error && <p role="alert" className="mt-3 max-w-prose font-medium text-warn">{error} Arşivin değişmedi.</p>}

            {pending && (
                <Dialog
                    title="Yedeği geri yükle"
                    description="Yedektekiler arşivine eklenir. Aynı yapım ikisinde de varsa yedekteki geçerli olur; başka hiçbir kaydın silinmez."
                    onClose={() => setPending(null)}
                    footer={
                        <>
                            <Button variant="quiet" onClick={() => setPending(null)}>Vazgeç</Button>
                            <Button
                                variant="primary"
                                onClick={() => {
                                    replace(mergeTables(exportLocalData(), pending.tables), 'Yedek geri yüklendi')
                                    setPending(null)
                                }}
                            >
                                Geri yükle
                            </Button>
                        </>
                    }
                >
                    <ul className="divide-y divide-line border-y border-line">
                        {LABELS.filter(([t]) => pending.counts[t]).map(([t, label]) => (
                            <li key={t} className="flex justify-between py-2">
                                <span>{label}</span>
                                <span className="font-semibold tabular-nums">{pending.counts[t].toLocaleString('tr-TR')}</span>
                            </li>
                        ))}
                    </ul>
                    {pending.skipped > 0 && (
                        <p className="mt-3 text-warn">{pending.skipped.toLocaleString('tr-TR')} satır okunamadığı için atlanacak.</p>
                    )}
                </Dialog>
            )}
            {wiping && (
                <Dialog
                    title="Bütün veriler silinsin mi?"
                    description="Listelerin, puanların, bölüm işaretlerin, özel listelerin ve profilin bu tarayıcıdan silinir."
                    onClose={() => setWiping(false)}
                    footer={
                        <>
                            <Button icon={Download} onClick={exportNow}>Önce yedek indir</Button>
                            <Button
                                variant="primary"
                                icon={Trash2}
                                onClick={() => {
                                    setWiping(false)
                                    const before = exportLocalData()
                                    try {
                                        clearLocalData()
                                        notify('Bütün veriler silindi', async () => replaceLocalData(before))
                                    } catch {
                                        notifyError('Silinemedi: tarayıcı deposuna yazılamıyor.')
                                    }
                                }}
                            >
                                Verileri sil
                            </Button>
                        </>
                    }
                />
            )}
        </section>
    )
}
