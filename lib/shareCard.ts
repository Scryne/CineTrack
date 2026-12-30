import { imageUrl } from './images'

export interface ShareCardData {
    heading: string
    subheading: string
    stats: { value: string; label: string }[]
    footer: string
    posters: string[]
}

export const CARD = { width: 1080, height: 1350 }
const PAPER = '#E9ECED'
const INK = '#14181B'
const MUTE = '#566066'
const MARK = '#C42A17'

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

/** Paylaşım kartını doğrudan tuvale çizer: ışık masasında dört kare, altında sayılar. */
export async function drawShareCard(canvas: HTMLCanvasElement, data: ShareCardData) {
    canvas.width = CARD.width
    canvas.height = CARD.height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Tuval açılamadı')
    const family = getComputedStyle(document.body).fontFamily
    const [images] = await Promise.all([Promise.all(data.posters.slice(0, 4).map((p) => loadImage(imageUrl(p, 342)))), document.fonts?.ready])
    const posters = images.filter((i): i is HTMLImageElement => i !== null)
    const pad = 80
    const inner = CARD.width - pad * 2

    ctx.fillStyle = PAPER
    ctx.fillRect(0, 0, CARD.width, CARD.height)
    ctx.textBaseline = 'alphabetic'

    ctx.fillStyle = INK
    ctx.fillText(fit(ctx, data.heading, 700, 84, inner, family), pad, 170)
    ctx.fillStyle = MUTE
    ctx.fillText(fit(ctx, data.subheading, 500, 38, inner, family), pad, 230)

    const gap = 24
    const w = (inner - gap * 3) / 4
    const h = w * 1.5
    const top = 310
    for (let i = 0; i < 4; i++) {
        const x = pad + i * (w + gap)
        ctx.save()
        ctx.beginPath()
        ctx.roundRect(x, top, w, h, 8)
        ctx.fillStyle = '#DCE1E3'
        ctx.fill()
        ctx.clip()
        const img = posters[i]
        if (img) ctx.drawImage(img, x, top, w, h)
        ctx.restore()
        if (img) {
            // Yağlı kalem tiki
            const [cx, cy, k] = [x + w - 58, top + h - 40, 3]
            for (const [color, line] of [[PAPER, 22], [MARK, 11]] as const) {
                ctx.beginPath()
                ctx.moveTo(cx, cy)
                ctx.quadraticCurveTo(cx + 3 * k, cy + 3 * k, cx + 5 * k, cy + 7 * k)
                ctx.quadraticCurveTo(cx + 9 * k, cy - 4 * k, cx + 18 * k, cy - 11 * k)
                ctx.strokeStyle = color
                ctx.lineWidth = line
                ctx.lineCap = 'round'
                ctx.lineJoin = 'round'
                ctx.stroke()
            }
        }
    }

    const colW = inner / 2
    data.stats.slice(0, 4).forEach((s, i) => {
        const x = pad + (i % 2) * colW
        const y = 880 + Math.floor(i / 2) * 190
        ctx.fillStyle = INK
        ctx.fillText(fit(ctx, s.value, 700, 104, colW - 30, family), x, y)
        ctx.fillStyle = MUTE
        ctx.fillText(fit(ctx, s.label, 500, 34, colW - 30, family), x, y + 48)
    })
    ctx.strokeStyle = '#C6CDD0'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(pad, 1200)
    ctx.lineTo(CARD.width - pad, 1200)
    ctx.stroke()
    ctx.fillStyle = INK
    ctx.fillText(fit(ctx, data.footer, 600, 34, inner - 220, family), pad, 1262)
    ctx.textAlign = 'right'
    ctx.fillStyle = MARK
    ctx.font = `700 34px ${family}`
    ctx.fillText('CineTrack', CARD.width - pad, 1262)
    ctx.textAlign = 'left'
}
