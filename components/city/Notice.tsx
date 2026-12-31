import type { ReactNode } from 'react'
import { Sky } from './Sky'

/** Veriye dokunmayan sahne: hata, bulunamayan sayfa ve giriş. Hata veriden gelmiş olabilir, bu yüzden kendi okumaz. */
export const Notice = ({ title, children, action, role }: { title: string; children: ReactNode; action: ReactNode; role?: 'alert' }) => (
    <div role={role} className="sahne duyuru">
        <Sky />
        <div className="page">
            <h1 className="display">{title}</h1>
            <p className="mt-3 max-w-prose text-[1.0625rem]">{children}</p>
            <div className="mt-6 flex flex-wrap gap-2">{action}</div>
        </div>
        <div aria-hidden className="bos-sokak"><span className="lamba" /></div>
    </div>
)
