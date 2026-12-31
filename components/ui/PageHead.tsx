import type { ReactNode } from 'react'
import { Horizon } from '@/components/city/Horizon'

/** Cümledeki sayıları izlenenin rengine boyar. */
export const Highlight = ({ children }: { children: string }) =>
    children.split(/(\d[\d.]*)/).map((part, i) => (i % 2 ? <span key={i} className="vurgu tabular-nums">{part}</span> : part))

/** Sayfa başı: başlık adı değil durumu söyler, arkasında şehrin ufku durur. */
export const PageHead = ({ title, children, action }: { title: ReactNode; children?: ReactNode; action?: ReactNode }) => (
    <Horizon>
        <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
            <div className="min-w-0 max-w-3xl">
                <h1 className="display">{typeof title === 'string' ? <Highlight>{title}</Highlight> : title}</h1>
                {children && <p className="mt-3 max-w-prose text-[1.0625rem]">{children}</p>}
            </div>
            {action && <div className="flex flex-wrap gap-2">{action}</div>}
        </div>
    </Horizon>
)
