import { memo } from 'react'
import { MAX_STARS, stars } from '@/lib/city'
import { cn } from '@/lib/utils'

/**
 * Gök: gece yıldızlar, gündüz kuşlar izlenen filmlerdir (biri bir film). Ay, güneş, bulut ve tepe manzaradır;
 * bina olmadıkları için diziyle karışmaz.
 */
export const Sky = memo(function Sky({ films = 0, className }: { films?: number; className?: string }) {
    const points = stars(films)
    return (
        <div aria-hidden className={cn('gok', className)}>
            <span className="gok-isik" />
            <span className="bulut b1" />
            <span className="bulut b2" />
            <span className="bulut b3" />
            <svg className="yildizlar">
                {points.map((p, i) => <circle key={i} cx={`${p.x}%`} cy={`${p.y}%`} r={p.size} opacity={p.glow} />)}
            </svg>
            <svg className="kuslar">
                {points.map((p, i) => (
                    <svg key={i} x={`${p.x}%`} y={`${p.y}%`} overflow="visible">
                        <path d={i % 2 ? 'M-4 -1q2 -3 4 0q2 -3 4 0' : 'M-3.5 -2q2 0 3.5 2q1.5 -2 3.5 -2'} opacity={0.35 + p.glow * 0.5} />
                    </svg>
                ))}
            </svg>
            <svg className="tepeler" viewBox="0 0 1440 220" preserveAspectRatio="none">
                <path className="t1" d="M0 120C160 60 270 70 420 112S700 40 880 84s300 40 560 -20V220H0z" />
                <path className="t2" d="M0 160C220 110 380 170 620 142s360 -50 520 -14 200 20 300 0V220H0z" />
            </svg>
        </div>
    )
})

export const skyNote = (films: number) =>
    films > MAX_STARS ? `Gökte son ${MAX_STARS} filmin` : films > 0 ? `Gökte izlediğin ${films.toLocaleString('tr-TR')} film` : null
