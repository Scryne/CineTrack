import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** Cümledeki sayıları izlenenin rengine boyar. */
export const Highlight = ({ children }: { children: string }) =>
    children.split(/(\d[\d.]*)/).map((part, i) => (i % 2 ? <span key={i} className="vurgu tabular-nums">{part}</span> : part))

/** Sayfanın üst bandı: üst çubuğun altından zemine inen kısa gökyüzü. Resim taşımaz, içerik ilk ekrana girer. */
export const Band = ({ children, className }: { children?: ReactNode; className?: string }) => (
    <div className={cn('bant', className)}>
        <div className="page">{children}</div>
    </div>
)

/** Sayfa başı: başlık adı değil durumu söyler. */
export const PageHead = ({ title, children, action }: { title: ReactNode; children?: ReactNode; action?: ReactNode }) => (
    <Band>
        <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
            <div className="min-w-0 max-w-3xl">
                <h1 className="display">{typeof title === 'string' ? <Highlight>{title}</Highlight> : title}</h1>
                {children && <p className="mt-1.5 max-w-prose text-ink-soft">{children}</p>}
            </div>
            {action && <div className="flex flex-wrap gap-2">{action}</div>}
        </div>
    </Band>
)
