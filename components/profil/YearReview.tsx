'use client'
import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Download } from 'lucide-react'
import type { Library } from '@/lib/library'
import { getCinemaPersonality } from '@/lib/cinema-personality'
import { computeStats, inYear, monthlyCounts } from '@/lib/stats'
import type { MediaInfo } from '@/hooks/useStats'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { cn } from '@/lib/utils'
import { ShareCard } from './ShareCard'

const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']
const n = (v: number) => v.toLocaleString('tr-TR')

/** Yıl özeti: adım adım okunur, sonunda paylaşım kartı iner. Yalnız o yılın kayıtlarını sayar. */
export function YearReview({ lib, info, name, onClose }: { lib: Library; info: MediaInfo; name: string; onClose: () => void }) {
    const year = new Date().getFullYear()
    const [step, setStep] = useState(0)
    const [sharing, setSharing] = useState(false)

    const { stats, months, best, personality, top } = useMemo(() => {
        const y = inYear(lib.watched, lib.episodes, year)
        const stats = computeStats(y.watched, y.episodes, info.films, info.series)
        const months = monthlyCounts(y.watched, y.episodes)
        const rated = lib.ratings.filter((r) => new Date(r.ratedAt).getFullYear() === year)
        const average = rated.length ? rated.reduce((s, r) => s + r.rating, 0) / rated.length : null
        return {
            stats,
            months,
            best: months.indexOf(Math.max(...months)),
            top: [...rated].sort((a, b) => b.rating - a.rating).slice(0, 3),
            personality: getCinemaPersonality({ ...stats, averageRating: average, topGenre: stats.genres[0]?.name ?? null }),
        }
    }, [lib, info, year])

    const hours = Math.round(stats.minutes / 60)
    const max = Math.max(...months, 1)
    const card = useMemo(
        () => ({
            heading: `${name || 'Benim'} ${year}`.trim(),
            subheading: 'yılın izleme özeti',
            stats: [
                { value: n(stats.films), label: 'film' },
                { value: n(stats.episodes), label: 'bölüm' },
                { value: n(hours), label: 'saat' },
                { value: stats.genres[0]?.name ?? 'Karışık', label: 'en çok izlediğim tür' },
            ],
            footer: personality.label,
            posters: lib.watched.filter((w) => new Date(w.watchedAt).getFullYear() === year).flatMap((w) => w.posterPath ?? []).slice(0, 4),
        }),
        [name, year, stats, hours, personality, lib]
    )
    if (sharing) return <ShareCard title={`${year} özetin`} fileName={`cinetrack-${year}.png`} data={card} onClose={() => setSharing(false)} />

    const steps = [
        <div key="sayi">
            <p className="text-lg text-ink-soft">Bu yıl</p>
            <p className="condensed mt-1 text-6xl font-bold tabular-nums tracking-tight">{n(stats.films)} <span className="text-2xl font-medium text-ink-mute">film</span></p>
            <p className="condensed mt-1 text-6xl font-bold tabular-nums tracking-tight">{n(stats.episodes)} <span className="text-2xl font-medium text-ink-mute">bölüm</span></p>
            <p className="mt-3 text-ink-soft">{stats.series > 0 ? `Bölümler ${n(stats.series)} farklı diziden.` : 'Bu yıl hiç dizi işaretlemedin.'}</p>
        </div>,
        <div key="saat">
            <p className="text-lg text-ink-soft">Ekran başında yaklaşık</p>
            <p className="condensed mt-1 text-6xl font-bold tabular-nums tracking-tight">{n(hours)} <span className="text-2xl font-medium text-ink-mute">saat</span></p>
            <p className="mt-3 text-ink-soft">En yoğun ayın {MONTHS[best]}: {n(months[best])} film ve bölüm.</p>
            <ol aria-label="Aylara göre izleme" className="mt-5 flex h-28 items-end gap-1.5">
                {months.map((c, i) => (
                    <li key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                        <span className="sr-only">{MONTHS[i]}: {c}</span>
                        <span aria-hidden className={cn('w-full rounded-t-[2px]', i === best ? 'bg-mark' : 'bg-ink-mute/45')} style={{ height: `${(c / max) * 80}%` }} />
                        <span aria-hidden className="edge text-xs">{MONTHS[i][0]}</span>
                    </li>
                ))}
            </ol>
        </div>,
        <div key="tur">
            <p className="text-lg text-ink-soft">En çok döndüğün tür</p>
            <p className="condensed mt-1 text-5xl font-bold tracking-tight">{stats.genres[0]?.name ?? 'Henüz belli değil'}</p>
            {top.length > 0 && (
                <>
                    <p className="mt-6 font-semibold">En yüksek puanların</p>
                    <ol className="mt-1 divide-y divide-line">
                        {top.map((r) => <li key={`${r.type}${r.id}`} className="flex justify-between gap-4 py-2"><span className="truncate">{r.title}</span><span className="font-bold tabular-nums text-mark">{r.rating}</span></li>)}
                    </ol>
                </>
            )}
        </div>,
        <div key="kisilik">
            <p className="text-lg text-ink-soft">{year} sinema kişiliğin</p>
            <p className="condensed mt-1 text-5xl font-bold tracking-tight">{personality.label}</p>
            <p className="mt-3 text-ink-soft">{personality.description}</p>
        </div>,
    ]
    const last = step === steps.length - 1

    return (
        <Dialog
            title={`${year} özetin`}
            onClose={onClose}
            footer={
                <>
                    <span className="edge mr-auto self-center" aria-live="polite">{step + 1} / {steps.length}</span>
                    <Button variant="quiet" icon={ChevronLeft} disabled={step === 0} onClick={() => setStep(step - 1)}>Geri</Button>
                    {last ? (
                        <Button variant="primary" icon={Download} onClick={() => setSharing(true)}>Kartını hazırla</Button>
                    ) : (
                        <Button variant="primary" icon={ChevronRight} onClick={() => setStep(step + 1)}>İleri</Button>
                    )}
                </>
            }
        >
            <div className="min-h-[17rem]">{steps[step]}</div>
        </Dialog>
    )
}
