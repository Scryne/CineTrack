import { cn } from '@/lib/utils'

/** Işıklı tik: "izledim". */
export function WatchedMark({ className, label = 'İzledin' }: { className?: string; label?: string }) {
    return (
        <span className={cn('inline-flex size-7 items-center justify-center isaret rounded-full bg-mark text-on-mark shadow-print', className)}>
            <svg viewBox="0 0 24 24" aria-hidden className="size-[62%]">
                <path d="M4.500 12.500l5 5L19.500 7" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="sr-only">{label}</span>
        </span>
    )
}

/** Elle daire içine alınmış sayı: "benim puanım". */
export function RatingMark({ value, className }: { value: number; className?: string }) {
    return (
        <span className={cn('inline-flex h-7 min-w-8 items-center justify-center rounded-[8px] bg-mark px-1.5 font-bold tabular-nums text-on-mark', className)}>
            <span className="sr-only">Puanın </span>
            {value}
        </span>
    )
}

export const formatScore = (score: number) => score.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
