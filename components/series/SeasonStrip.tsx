import { cn } from '@/lib/utils'
import type { SeasonProgress } from '@/lib/progress'

/** Sezon şeridi: her bölüm bir kare. Dolu izlendi, boş izlenmedi, kesikli yayınlanmadı. */
export function SeasonStrip({ season, className }: { season: Pick<SeasonProgress, 'total' | 'aired' | 'watched'>; className?: string }) {
    const { total, aired, watched } = season
    if (total > 40) {
        return (
            <span aria-hidden className={cn('flex h-2.5 w-full overflow-hidden rounded-[2px] bg-well', className)}>
                <span className="bg-mark" style={{ width: `${(watched / total) * 100}%` }} />
                <span className="bg-ink-mute/45" style={{ width: `${((aired - watched) / total) * 100}%` }} />
            </span>
        )
    }
    return (
        <span aria-hidden className={cn('flex w-full gap-[3px]', className)}>
            {Array.from({ length: total }, (_, i) => (
                <span
                    key={i}
                    className={cn('h-2.5 max-w-5 flex-1 rounded-[2px]', i < watched ? 'bg-mark' : i < aired ? 'bg-ink-mute/45' : 'unaired')}
                />
            ))}
        </span>
    )
}
