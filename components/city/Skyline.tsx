import { memo, useMemo } from 'react'
import { planBuilding } from '@/lib/city'
import type { TrackedSeries } from '@/hooks/useTracked'
import { cn } from '@/lib/utils'
import { FarBuilding } from './Building'

/** Ufuk: şehrin geri kalanı, uzaktan. Burada da her siluet gerçek bir dizidir; süs bina çizilmez. */
export const Skyline = memo(function Skyline({ series, height, limit = 24, className }: { series: TrackedSeries[]; height: number; limit?: number; className?: string }) {
    const plans = useMemo(() => series.slice(0, limit).map((s) => ({ id: s.id, plan: planBuilding(s.id, s.progress.seasons, height) })), [series, height, limit])
    if (!plans.length) return null
    return <div aria-hidden className={cn('ufuk', className)}>{plans.map(({ id, plan }) => <FarBuilding key={id} plan={plan} />)}</div>
})
