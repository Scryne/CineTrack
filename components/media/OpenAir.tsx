import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Sky } from '@/components/city/Sky'
import { Still } from './Poster'

/**
 * Açık hava sineması: filmin sahnesi perdede durur. Film izlenince perdenin çevresi canlanır (gece ampuller yanar,
 * gündüz flamalar asılır). Öndeki on koltuk puandır: 8 veren sekiz dolu koltuk görür.
 */
export function OpenAir({ image, title, watched, rating, head, children }: { image: string | null; title: string; watched: boolean; rating?: number; head: ReactNode; children: ReactNode }) {
    return (
        <div className="acikhava">
            <Sky films={0} />
            <div className="page acikhava-ic">
                <div className="acikhava-bas min-w-0">{head}</div>
                <div aria-hidden className={cn('perde', watched && 'perde-acik')}>
                    <div className="perde-cerceve"><Still path={image} title={title} sizes="(min-width: 1024px) 720px, 100vw" priority className="rounded-[3px]" /></div>
                    <div className="koltuklar">
                        {Array.from({ length: 10 }, (_, i) => <span key={i} className={cn('koltuk', rating !== undefined && i < rating && 'koltuk-dolu')} />)}
                    </div>
                </div>
                <div className="acikhava-bilgi min-w-0">{children}</div>
            </div>
        </div>
    )
}
