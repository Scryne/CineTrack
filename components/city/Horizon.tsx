'use client'
import type { ReactNode } from 'react'
import { useLibrary } from '@/hooks/useLibrary'
import { useMedia } from '@/hooks/useMedia'
import { useTracked } from '@/hooks/useTracked'
import { cn } from '@/lib/utils'
import { Skyline } from './Skyline'
import { Sky } from './Sky'

/** Sayfa başındaki ufuk: gökyüzü ve kullanıcının kendi şehrinin silueti. Arşiv boşsa yalnız manzara kalır. */
export function Horizon({ children, className }: { children: ReactNode; className?: string }) {
    const { data: lib } = useLibrary()
    const { series } = useTracked(lib)
    const wide = useMedia('(min-width: 1024px)')
    return (
        <div className={cn('ufuk-bas', className)}>
            <Sky films={Math.min(160, lib?.watched.filter((w) => w.type === 'film').length ?? 0)} />
            <Skyline series={series} height={wide ? 128 : 64} limit={wide ? 40 : 14} />
            <div className="page">{children}</div>
        </div>
    )
}
