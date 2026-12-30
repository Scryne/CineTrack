import type { ReactNode } from 'react'

/** Sayfa başı: başlık adı değil durumu söyler. */
export const PageHead = ({ title, children, action }: { title: ReactNode; children?: ReactNode; action?: ReactNode }) => (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 pb-6 pt-8 sm:pt-10">
        <div className="min-w-0 max-w-3xl">
            <h1 className="display">{title}</h1>
            {children && <p className="mt-2 text-ink-soft">{children}</p>}
        </div>
        {action && <div className="flex flex-wrap gap-2">{action}</div>}
    </div>
)
