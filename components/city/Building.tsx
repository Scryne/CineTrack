import { hash, type Plan, type Spot } from '@/lib/city'
import { cn } from '@/lib/utils'

/** Çatının üstünde ne varsa: vinç yalnız yayınlanmamış bölümü olan dizide durur, yani o da veridir. */
function Roof({ plan: p }: { plan: Plan }) {
    const { width: w, depth: d, rise: u } = p
    const mid = w / 2 + d / 2
    switch (p.roof) {
        case 'vinc': {
            const x = w * 0.34
            const arm = Math.min(w * 0.6, 46)
            return (
                <g className="b-crane">
                    <path d={`M${x} ${-u}V-40M${x + 5} ${-u}V-40M${x} -14l5 -8M${x} -22l5 -8M${x} -30l5 -8`} />
                    <path d={`M${x - 14} -36H${x + arm}M${x + 2.5} -46L${x + arm} -36M${x + 2.5} -46L${x - 14} -36M${x + 2.5} -46v10`} />
                    <path d={`M${x + arm - 7} -36v13`} />
                    <path className="b-solid" d={`M${x - 16} -36h6v7h-6zM${x + arm - 11} -23h8v5h-8z`} />
                </g>
            )
        }
        case 'depo':
            return (
                <g className="b-prop">
                    <path className="b-solid" d={`M${mid - 9} -22h18v12h-18zM${mid - 10} -22l10 -6l10 6z`} />
                    <path d={`M${mid - 6} -10V${-u / 2}M${mid + 6} -10V${-u / 2}M${mid - 9} -17h18`} />
                </g>
            )
        case 'anten':
            return (
                <g className="b-prop">
                    <path className="b-solid" d={`M${mid - 11} ${-u / 2 - 7}h22v7h-22z`} />
                    <path d={`M${mid} ${-u / 2 - 7}V-32M${mid - 6} -22h12M${mid - 4} -26h8`} />
                    <circle className="b-beacon" cx={mid} cy={-33} r={1.9} />
                </g>
            )
        case 'besik':
            return (
                <g>
                    <path className="b-side" d={`M${w} 0L${w / 2 + d} ${-Math.min(20, w * 0.3) - u}L${w + d} ${-u}z`} />
                    <path className="b-tile" d={`M-3 0L${w / 2} ${-Math.min(20, w * 0.3)}L${w / 2 + d} ${-Math.min(20, w * 0.3) - u}L${w + d} ${-u}L${w + 3} 0z`} />
                    <path className="b-gable" d={`M0 0L${w / 2} ${-Math.min(20, w * 0.3)}L${w} 0z`} />
                </g>
            )
        case 'bahce':
            return (
                <g className="b-green">
                    <circle cx={mid - 12} cy={-u - 3} r={5} />
                    <circle cx={mid - 4} cy={-u - 5} r={6.5} />
                    <circle cx={mid + 6} cy={-u - 3} r={5} />
                    <circle cx={mid + 13} cy={-u - 2} r={3.6} />
                </g>
            )
        case 'tac':
            return (
                <g>
                    <path className="b-side" d={`M${w * 0.8} ${-u / 2}h${d * 0.7}v-12h${-d * 0.7}zM${w * 0.64} ${-12 - u / 2}h${d * 0.6}v-9h${-d * 0.6}z`} />
                    <path className="b-wall" d={`M${w * 0.2} 0v${-12 - u / 2}h${w * 0.6}V0zM${w * 0.36} ${-12 - u / 2}v-9h${w * 0.28}v9z`} />
                    <path className="b-line" d={`M${w * 0.2} ${-12 - u / 2}h${w * 0.6}M${w * 0.36} ${-21 - u / 2}h${w * 0.28}M${w / 2} ${-21 - u / 2}v-11`} />
                </g>
            )
        default:
            return <path className="b-prop b-solid" d={`M${w * 0.18} ${-u / 2 - 6}h14v6h-14zM${w * 0.62} ${-u / 2 - 9}h9v9h-9z`} />
    }
}

/** Kapı, vitrin ve kaldırım eşyası: insan ölçeği. Pencerelerle karışmasın diye hiçbiri ışıklı kare değildir. */
function Ground({ plan: p, id, furnished }: { plan: Plan; id: string | number; furnished: boolean }) {
    const { width: w, height: h, base: b, depth: d } = p
    const door = Math.min(13, b * 0.62)
    const x = w / 2 - door / 2
    const end = w + d + 13
    return (
        <>
            <path className="b-base" d={`M0 ${h - b}h${w}v${b}h${-w}z`} />
            <path className="b-line" d={`M-2 ${h - b}h${w + 4}`} />
            <path className="b-door" d={`M${x} ${h}v${-b * 0.68}a${door / 2} ${door / 2} 0 0 1 ${door} 0V${h}z`} />
            {w > 46 && <path className="b-shop" d={`M${w * 0.1} ${h - b * 0.62}h${w * 0.2}v${b * 0.4}h${-w * 0.2}zM${w * 0.7} ${h - b * 0.62}h${w * 0.2}v${b * 0.4}h${-w * 0.2}z`} />}
            {furnished && (hash(id, 5) % 2 ? (
                <g className="b-lamp">
                    <path className="b-cone" d={`M${end - 1} ${h - 41}l-13 41h26z`} />
                    <path d={`M${end} ${h}v-40q0 -5 -6 -5`} />
                    <circle cx={end - 6} cy={h - 44} r={2.6} />
                </g>
            ) : (
                <g className="b-tree">
                    <path d={`M${end} ${h}v-15`} />
                    <circle cx={end} cy={h - 25} r={9} />
                    <circle cx={end - 6} cy={h - 18} r={6.5} />
                    <circle cx={end + 6} cy={h - 19} r={6} />
                </g>
            ))}
        </>
    )
}

export const ROOF_ROOM = 50
const STREET_ROOM = 24

/**
 * Bir dizinin binası. Pencereler toplu yollardır (700 bölüm de 700 öğe değildir). `next` sıradaki bölümün penceresi,
 * `spark` az önce işaretlenen bölümün penceresidir. `spill` sağ komşudan yan yüze vuran ışıktır.
 */
export function Building({ id, plan: p, next, spark, spill = 0, furnished = true, className }: {
    id: string | number
    plan: Plan
    next?: Spot | null
    spark?: (Spot & { key: string }) | null
    spill?: number
    furnished?: boolean
    className?: string
}) {
    const { width: w, height: h, depth: d, rise: u, window: win } = p
    const share = p.counts.seen / Math.max(1, p.total)
    const total = { w: w + d + (furnished ? STREET_ROOM : 2) + 4, h: h + ROOF_ROOM }
    return (
        <svg aria-hidden width={total.w} height={total.h} viewBox={`-4 ${-ROOF_ROOM} ${total.w} ${total.h}`} className={cn('bina', `mat-${p.material}`, `f-${p.facade}`, win.w < 7 && 'ince', className)}>
            {share > 0 && <ellipse className="b-aura" cx={w / 2} cy={h * 0.62} rx={w * 0.95} ry={h * 0.6} opacity={0.25 + share * 0.75} />}
            <path className="b-top" d={`M0 0L${d} ${-u}H${w + d}L${w} 0z`} />
            {p.roof !== 'besik' && <Roof plan={p} />}
            <path className="b-side" d={`M${w} 0L${w + d} ${-u}V${h}H${w}z`} />
            {spill > 0 && <path className="b-spill" opacity={spill} d={`M${w} ${h * 0.25}L${w + d} ${h * 0.2}V${h}H${w}z`} />}
            {p.roof === 'besik' && <Roof plan={p} />}
            <path className="b-wall" d={`M0 0h${w}v${h}h${-w}z`} />
            {p.facade === 'tugla' && <path className="b-brick" d={`M0 0h${w}v${h}h${-w}z`} />}
            {p.relief && <path className="b-relief" d={p.relief} />}
            <path className="b-light" d={`M0 0h${w}v${h}h${-w}z`} />
            {p.bands.map((y) => <path key={y} className="b-band" d={`M-2 ${y}h${w + 4}v2.6h${-w - 4}z`} />)}
            {p.roof !== 'besik' && <path className="b-parapet" d={`M-2 -2h${w + 4}v5h${-w - 4}z`} />}
            {p.sills && <path className="b-sill" d={p.sills} />}
            <path className="p-kapali" d={p.dark} />
            <path className="p-insaat" d={p.unaired} />
            {p.lit.map((path, i) => path && <path key={i} className={`p-acik t-${i}`} d={path} />)}
            {p.bars && <path className="b-bar" d={p.bars} />}
            {p.awnings && <path className="p-tente" d={p.awnings} />}
            <Ground plan={p} id={id} furnished={furnished} />
            {next && (
                <>
                    <rect className="p-hale" x={next.x - 3.5} y={next.y - 3.5} width={win.w + 7} height={win.h + 7} rx={2.5} />
                    <rect className="p-siradaki" x={next.x} y={next.y} width={win.w} height={win.h} />
                </>
            )}
            {spark && (
                <g key={spark.key} className="p-kivilcim">
                    <circle cx={spark.x + win.w / 2} cy={spark.y + win.h / 2} r={Math.max(26, win.w * 2.4)} />
                    <rect x={spark.x} y={spark.y} width={win.w} height={win.h} />
                </g>
            )}
        </svg>
    )
}

/** Uzaktaki bina: yine gerçek bir dizi, ama yalnız silueti ve puslu ışıkları. */
export function FarBuilding({ plan: p }: { plan: Plan }) {
    const { width: w, height: h } = p
    return (
        <svg aria-hidden width={w} height={h + 14} viewBox={`0 -14 ${w} ${h + 14}`} className="uzak">
            <path className="u-duvar" d={p.roof === 'besik' ? `M0 0L${w / 2} -10L${w} 0V${h}H0z` : p.roof === 'tac' ? `M0 0h${w * 0.2}v-9h${w * 0.6}v9h${w * 0.2}v${h}H0z` : `M0 0h${w}v${h}H0z`} />
            <path className="u-isik" d={p.lit.join('')} />
        </svg>
    )
}

/** Bütün binaların paylaştığı dokular; kabukta bir kez durur. */
export const CityDefs = () => (
    <svg aria-hidden width="0" height="0" className="absolute">
        <defs>
            <linearGradient id="isik-duvar" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" className="g-isik-0" />
                <stop offset=".45" className="g-isik-1" />
                <stop offset="1" className="g-isik-2" />
            </linearGradient>
            <linearGradient id="isik-cam" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" className="g-cam-0" />
                <stop offset="1" className="g-cam-1" />
            </linearGradient>
            <linearGradient id="isik-koni" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#ffd98a" stopOpacity=".5" />
                <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="isik-hale">
                <stop offset="0" stopColor="#ffb85c" stopOpacity=".5" />
                <stop offset="1" stopColor="#ffb85c" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="isik-kivilcim">
                <stop offset="0" className="g-kivilcim" stopOpacity=".95" />
                <stop offset="1" className="g-kivilcim" stopOpacity="0" />
            </radialGradient>
            <pattern id="tugla" width="9" height="6" patternUnits="userSpaceOnUse">
                <path d="M0 .5h9M0 3.5h9M2.5 .5v3M7 3.5v3" className="d-tugla" />
            </pattern>
        </defs>
    </svg>
)
