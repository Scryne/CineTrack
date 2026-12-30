import { cn } from '@/lib/utils'

/** Elle çizilmiş tik: "izledim". */
export function WatchedMark({ className, label = 'İzledin' }: { className?: string; label?: string }) {
    return (
        <span className={cn('inline-flex size-7 items-center justify-center rounded-full bg-sheet text-mark shadow-print', className)}>
            <svg viewBox="0 0 24 24" aria-hidden className="pencil -mr-1 -mt-1 size-7">
                <path pathLength={1} d="M4.2 12.6c1.7 1.5 3.1 3.6 4.3 6.1 2.4-6 6.4-11.3 12.1-15.2" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="sr-only">{label}</span>
        </span>
    )
}

/** Elle daire içine alınmış sayı: "benim puanım". */
export function RatingMark({ value, className }: { value: number; className?: string }) {
    return (
        <span className={cn('relative inline-flex h-7 min-w-8 items-center justify-center px-1 font-bold tabular-nums text-mark', className)}>
            <svg viewBox="0 0 40 32" preserveAspectRatio="none" aria-hidden className="pencil absolute inset-0 h-full w-full">
                <path pathLength={1} d="M27 4.5C17 1.8 4.5 6.2 3.6 15.6 2.7 25 13 29.6 22.4 28.8 32 28 38.200 21 36.600 13.400 35.200 6.600 27.500 3 18.500 4.200" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" />
            </svg>
            <span className="sr-only">Puanın </span>
            {value}
        </span>
    )
}

export const formatScore = (score: number) => score.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
