import type { Plan } from './city'
import { imageUrl } from './images'

export interface ShareCardData {
    heading: string
    subheading: string
    stats: { value: string; label: string }[]
    footer: string
    posters: string[]
    /** Kartın sokağı: kullanıcının kendi dizileri. */
    city: Plan[]
    /** Gökteki yıldız sayısı: izlenen film. */
    films: number
}

export const CARD = { width: 1080, height: 1350 }
/** Kartta binaların en fazla boyu; planlar bu boyla kurulur. */
export const CARD_BUILDING = 300
const STREET_Y = 1230

const INK = '#F3F4FF'
const MUTE = '#CDD4F5'
const LIT = ['#FFC75A', '#FFE2A1', '#FFAB4D']
const WALLS = ['#6b4a6e', '#7a4356', '#2f6076', '#59629c', '#3b4a9e', '#78486e', '#3c6a6b', '#5d4694']

function loadImage(src: string): Promise<HTMLImageElement | null> {
    return new Promise((resolve) => {
        const img = new Image()
        const timer = setTimeout(() => resolve(null), 8000)
        img.crossOrigin = 'anonymous'
        img.onload = () => {
            clearTimeout(timer)
            resolve(img)
        }
        img.onerror = () => {
            clearTimeout(timer)
            resolve(null)
        }
        img.src = src
    })
}

/** Metni verilen genişliğe sığana dek küçültür; yine sığmazsa kısaltır. */
function fit(ctx: CanvasRenderingContext2D, text: string, weight: number, size: number, max: number, family: string) {
    let s = size
    do ctx.font = `${weight} ${s}px ${family}`
    while (ctx.measureText(text).width > max && (s -= 4) > size * 0.5)
    let out = text
    while (ctx.measureText(out).width > max && out.length > 1) out = `${out.slice(0, -2).trimEnd()}…`
    return out
}

const gapOf = (p: Plan) => p.width + p.depth + 14

/** Karta sığan binalar, soldan sağa. */
export function cardStreet(city: Plan[], room = CARD.width - 120): Plan[] {
    const out: Plan[] = []
    let used = 0
    for (const p of city) {
        if (used + gapOf(p) > room) continue
        used += gapOf(p)
        out.push(p)
    }
    return out
}

function drawBuilding(ctx: CanvasRenderingContext2D, p: Plan, x: number) {
    const { width: w, height: h, depth: d, rise: u } = p
    const fill = (path: string, color: string) => {
        ctx.fillStyle = color
        ctx.fill(new Path2D(path))
    }
    const wall = WALLS[p.material % WALLS.length]
    ctx.save()
    ctx.translate(x, STREET_Y - h)
    fill(`M0 0L${d} ${-u}H${w + d}L${w} 0zM${w} 0L${w + d} ${-u}V${h}H${w}z`, wall)
    fill(`M${w} 0L${w + d} ${-u}V${h}H${w}z`, 'rgb(8 12 42 / .48)')
    fill(`M0 0L${d} ${-u}H${w + d}L${w} 0z`, 'rgb(8 12 42 / .2)')
    fill(`M0 0h${w}v${h}H0z`, wall)
    fill(`M-2 -2h${w + 4}v5h${-w - 4}z${p.bands.map((y) => `M-2 ${y}h${w + 4}v2.6h${-w - 4}z`).join('')}`, 'rgb(214 222 255 / .3)')
    fill(p.dark, 'rgb(10 15 53 / .72)')
    p.lit.forEach((path, i) => path && fill(path, LIT[i]))
    if (p.unaired) {
        ctx.strokeStyle = '#AAB4EA'
        ctx.setLineDash([2.4, 2])
        ctx.stroke(new Path2D(p.unaired))
        ctx.setLineDash([])
    }
    fill(`M0 ${h - p.base}h${w}v${p.base}H0z`, 'rgb(8 12 42 / .38)')
    ctx.restore()
}

/** Paylaşım kartını doğrudan tuvale çizer: gece göğü, sayılar, dört afiş ve kullanıcının kendi sokağı. */
export async function drawShareCard(canvas: HTMLCanvasElement, data: ShareCardData) {
    canvas.width = CARD.width
    canvas.height = CARD.height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Tuval açılamadı')
    const family = getComputedStyle(document.body).fontFamily
    const [images] = await Promise.all([Promise.all(data.posters.slice(0, 4).map((p) => loadImage(imageUrl(p, 342)))), document.fonts?.ready])
    const posters = images.filter((i): i is HTMLImageElement => i !== null)
    const pad = 72
    const inner = CARD.width - pad * 2

    const sky = ctx.createLinearGradient(0, 0, 0, STREET_Y)
    for (const [at, color] of [[0, '#0E1440'], [0.45, '#2A2F74'], [0.78, '#7F4F80'], [1, '#F0975F']] as const) sky.addColorStop(at, color)
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, CARD.width, CARD.height)
    ctx.fillStyle = '#FFF8E4'
    for (let i = 0; i < Math.min(data.films, 300); i++) {
        // Yerleri sabittir: aynı arşiv aynı kartı verir.
        const [a, b] = [Math.sin(i * 127.1 + 11) * 43758.5453, Math.sin(i * 311.7 + 23) * 24634.6345]
        ctx.globalAlpha = 0.25 + ((a * 7) % 1 + 1) % 1 * 0.5
        ctx.beginPath()
        const [sx, sy] = [(((a % 1) + 1) % 1) * CARD.width, (((b % 1) + 1) % 1) ** 1.2 * 940]
        // Yazının arkası temiz kalır.
        if (sx < 860 && sy > 60 && sy < 600) continue
        ctx.arc(sx, sy, 1.2 + (i % 5) * 0.35, 0, 7)
        ctx.fill()
    }
    ctx.globalAlpha = 1

    ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = INK
    ctx.fillText(fit(ctx, data.heading, 700, 88, inner, family), pad, 150)
    ctx.fillStyle = MUTE
    ctx.fillText(fit(ctx, data.subheading, 600, 38, inner, family), pad, 208)

    const colW = inner / 2
    data.stats.slice(0, 4).forEach((s, i) => {
        const x = pad + (i % 2) * colW
        const y = 352 + Math.floor(i / 2) * 170
        ctx.fillStyle = '#FFCF6B'
        ctx.fillText(fit(ctx, s.value, 700, 100, colW - 30, family), x, y)
        ctx.fillStyle = INK
        ctx.fillText(fit(ctx, s.label, 600, 34, colW - 30, family), x, y + 46)
    })

    const w = 168
    const h = w * 1.5
    posters.forEach((img, i) => {
        const x = pad + i * (w + 20)
        ctx.save()
        ctx.beginPath()
        ctx.roundRect(x, 618, w, h, 10)
        ctx.clip()
        ctx.drawImage(img, x, 618, w, h)
        ctx.restore()
    })

    ctx.fillStyle = 'rgb(51 48 106 / .6)'
    ctx.fill(new Path2D(`M0 1090C200 1020 420 1110 620 1060S900 1010 1080 1070V${STREET_Y}H0z`))
    const street = cardStreet(data.city)
    let x = (CARD.width - street.reduce((n, p) => n + gapOf(p), 0) + 14) / 2
    for (const p of street) {
        drawBuilding(ctx, p, x)
        x += gapOf(p)
    }

    ctx.fillStyle = '#10153C'
    ctx.fillRect(0, STREET_Y, CARD.width, CARD.height - STREET_Y)
    ctx.fillStyle = '#2C3570'
    ctx.fillRect(0, STREET_Y, CARD.width, 9)
    ctx.fillStyle = INK
    ctx.fillText(fit(ctx, data.footer, 600, 34, inner - 220, family), pad, 1302)
    ctx.textAlign = 'right'
    ctx.fillStyle = '#FFCF6B'
    ctx.font = `700 36px ${family}`
    ctx.fillText('CineTrack', CARD.width - pad, 1302)
    ctx.textAlign = 'left'
}
