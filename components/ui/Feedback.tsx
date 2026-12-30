'use client'
import type { ReactNode } from 'react'
import { CloudOff, RotateCw } from 'lucide-react'
import { describeError } from '@/lib/errors'
import { cn } from '@/lib/utils'
import { Button } from './Button'

export function EmptyState({ title, children, action, className }: { title: string; children?: ReactNode; action?: ReactNode; className?: string }) {
    return (
        <div className={cn('flex flex-col items-start gap-2 rounded-panel border border-dashed border-line px-5 py-8 sm:px-8', className)}>
            <h2 className="text-title">{title}</h2>
            {children && <p className="max-w-prose text-ink-soft">{children}</p>}
            {action && <div className="mt-3 flex flex-wrap gap-2">{action}</div>}
        </div>
    )
}

export function ErrorState({ error, onRetry, className }: { error: unknown; onRetry?: () => void; className?: string }) {
    const { title, body } = describeError(error)
    return (
        <div role="alert" className={cn('flex flex-col items-start gap-2 rounded-panel border border-line bg-sheet px-5 py-6', className)}>
            <p className="flex items-center gap-2 font-semibold text-warn">
                <CloudOff size={18} aria-hidden /> {title}
            </p>
            <p className="max-w-prose text-ink-soft">{body}</p>
            {onRetry && (
                <Button size="sm" icon={RotateCw} onClick={onRetry} className="mt-2">
                    Yeniden dene
                </Button>
            )}
        </div>
    )
}

/** Küçük uyarı: sayfa çalışıyor ama bir parçası eksik. */
export function PartialNotice({ children, onRetry }: { children: ReactNode; onRetry?: () => void }) {
    return (
        <p role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-warn">
            {children}
            {onRetry && (
                <button type="button" onClick={onRetry} className="min-h-10 font-semibold underline underline-offset-4">
                    Yeniden dene
                </button>
            )}
        </p>
    )
}

export function PosterSkeletons({ count = 6, className }: { count?: number; className?: string }) {
    return (
        <>
            {Array.from({ length: count }, (_, i) => (
                <div key={i} aria-hidden className={className}>
                    <div className="skeleton aspect-[2/3] w-full" />
                    <div className="skeleton mt-2 h-4 w-3/4" />
                    <div className="skeleton mt-2 h-3 w-1/2" />
                </div>
            ))}
        </>
    )
}

export const PageLoading = ({ label = 'Yükleniyor' }: { label?: string }) => (
    <div className="page py-10" role="status">
        <span className="sr-only">{label}</span>
        <div className="skeleton h-9 w-2/3 max-w-md" />
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 lg:grid-cols-6">
            <PosterSkeletons count={12} />
        </div>
    </div>
)
