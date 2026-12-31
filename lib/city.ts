import type { Mark, SeasonProgress, SeriesProgress } from './progress'

/**
 * Şehrin geometrisi: bina dizi, kat sezon, pencere bölüm. Burada yalnız ölçü ve yol hesaplanır; renk CSS'ten gelir
 * (gece ve gündüz aynı çizimi başka boyar), paylaşım kartı da aynı yolları tuvale çizer.
 */
export type Floor = Pick<SeasonProgress, 'seasonNumber' | 'marks'>
export type Facade = 'tugla' | 'cam' | 'deco' | 'balkon' | 'kemer'
export type Roof = 'duz' | 'depo' | 'anten' | 'besik' | 'bahce' | 'vinc' | 'tac'

export const MATERIALS = 8
const FACADES: Facade[] = ['tugla', 'balkon', 'deco', 'cam', 'kemer']
const ROOFS: Roof[] = ['depo', 'duz', 'anten', 'bahce', 'besik']

/** Aynı dizi her yerde aynı binadır: görünüm kimlikten türer, sıradan ya da rastgelelikten değil. */
export function hash(seed: string | number, salt = 0): number {
    let h = 2166136261 ^ salt
    for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    return (h ^ (h >>> 16)) >>> 0
}
const unit = (seed: string | number, salt: number) => (hash(seed, salt) % 10_000) / 10_000

export interface Spot { x: number; y: number }
export interface Plan {
    facade: Facade
    roof: Roof
    material: number
    width: number
    height: number
    /** Yan yüzün eni ve yukarı kayması. */
    depth: number
    rise: number
    window: { w: number; h: number; gap: number }
    base: number
    /** Üç ışık tonu, sönük ve yayınlanmamış pencereler; hepsi tek yol. */
    lit: [string, string, string]
    dark: string
    unaired: string
    /** Yalnız ayrıntının okunduğu boyda dolar. */
    awnings: string
    bars: string
    sills: string
    /** Sezon ayrımı: kornişlerin üst kenarı. */
    bands: number[]
    /** Cephe dokusu: sütunlar, bölmeler ya da balkonlar. */
    relief: string
    counts: { seen: number; open: number; unaired: number }
    total: number
    at: (season: number, index: number) => Spot | null
}

/** [pencere eni, boyu, aralık]: bölüm sayısı arttıkça küçülür. */
const SIZES: [number, number, number][] = [[18, 22, 9], [15, 18, 7], [12, 14, 6], [10, 11, 5], [8, 9, 4], [6, 7, 3], [5, 5, 2], [4, 4, 1.5], [3, 3, 1.2]]
const r = (n: number) => Math.round(n * 10) / 10

/**
 * Bina boyu bölüm sayısının logaritmasıyla uzar ve tavana dayanır: 700 bölümlük dizi komşularını ezmez, pencereleri
 * küçülür; tek bölümlük dizi de görünür bir ev olur.
 */
export function targetHeight(total: number, max: number): number {
    const share = 0.3 + 0.7 * Math.min(1, Math.log2(Math.max(1, total)) / 6.6)
    return max * share
}

export function planBuilding(id: string | number, seasons: Floor[], max: number): Plan {
    const floors = seasons.filter((s) => s.marks.length > 0)
    const total = floors.reduce((n, s) => n + s.marks.length, 0)
    const goal = targetHeight(total, max)
    const widest = Math.max(1, ...floors.map((s) => s.marks.length))
    const k = Math.min(1, max / 300)
    const base = Math.round(12 + 10 * k)
    const limit = max * 0.56
    const rowsFor = (c: number) => floors.reduce((n, s) => n + Math.ceil(s.marks.length / c), 0)

    let [w, h, gap] = SIZES[0]
    let columns = 1
    let fits = false
    for (const [sw, sh, sg] of SIZES) {
        ;[w, h, gap] = [sw * (0.6 + 0.4 * k), sh * (0.6 + 0.4 * k), sg * (0.6 + 0.4 * k)].map(r)
        const tall = (c: number) => rowsFor(c) * (h + gap) + floors.length * gap + base + gap
        columns = Math.min(widest, total < 4 ? 1 : 3)
        while (columns < widest && tall(columns) > goal) columns++
        fits = tall(columns) <= goal * 1.12 && columns * (w + gap) <= limit
        if (fits) break
    }
    if (!fits) {
        // Binlerce bölümlük dizi: pencere yine bir bölümdür ama küçülür, bina komşularını ezmez.
        const scaleFor = (c: number) => Math.min(1, (goal - base) / (rowsFor(c) * (h + gap) + (floors.length + 1) * gap), limit / (c * (w + gap)))
        columns = 1
        for (let c = 2; c <= widest; c++) if (scaleFor(c) > scaleFor(columns)) columns = c
        const s = scaleFor(columns)
        ;[w, h, gap] = [w * s, h * s, gap * s]
    }
    const band = gap
    const side = gap + 4 * k
    const width = r(Math.max(columns * (w + gap) - gap + side * 2, 34 * k))
    const height = r(rowsFor(columns) * (h + gap) + floors.length * band + base + gap)
    const left = (width - (columns * (w + gap) - gap)) / 2

    const facade = total < 4 ? 'tugla' : w < 6 ? (hash(id, 3) % 2 ? 'cam' : 'deco') : FACADES[hash(id, 3) % FACADES.length]
    const counts = { seen: 0, open: 0, unaired: 0 }
    const lit: Plan['lit'] = ['', '', '']
    let [dark, unaired, awnings, bars, sills, relief] = ['', '', '', '', '', '']
    const spots = new Map<string, Spot>()
    const bands: number[] = []
    const arch = facade === 'kemer' && w >= 7
    const detailed = w >= 7

    let y = height - base
    for (const s of floors) {
        const rows = Math.ceil(s.marks.length / columns)
        s.marks.forEach((m: Mark, i) => {
            const px = r(left + (i % columns) * (w + gap))
            const py = r(y - (Math.floor(i / columns) + 1) * (h + gap) + gap * 0.4)
            spots.set(`${s.seasonNumber}:${i}`, { x: px, y: py })
            const shape = arch
                ? `M${px} ${r(py + w / 2)}a${r(w / 2)} ${r(w / 2)} 0 0 1 ${w} 0V${r(py + h)}H${px}z`
                : `M${px} ${py}h${w}v${h}h${-w}z`
            counts[m]++
            if (m === 'seen') {
                const tone = unit(id, s.seasonNumber * 997 + i)
                lit[tone < 0.62 ? 0 : tone < 0.86 ? 1 : 2] += shape
                if (detailed) awnings += `M${r(px - 1)} ${r(py - 1)}h${r(w + 2)}l1.6 ${r(h * 0.34)}h${r(-w - 5.2)}z`
            } else if (m === 'open') dark += shape
            else unaired += shape
            if (detailed && m !== 'unaired') {
                sills += `M${r(px - 1.5)} ${r(py + h + 1)}h${r(w + 3)}`
                if (w >= 9) bars += `M${r(px + w / 2)} ${r(py + (arch ? w / 4 : 0))}V${r(py + h)}M${px} ${r(py + h * 0.45)}h${w}`
            }
        })
        if (facade === 'balkon' && detailed) {
            for (let n = 0; n < rows; n++) {
                const by = r(y - n * (h + gap) - gap * 0.6 + 1)
                relief += `M${r(left - 3)} ${by}h${r(width - left * 2 + 6)}M${r(left - 3)} ${r(by - h * 0.34)}h${r(width - left * 2 + 6)}`
            }
        }
        y -= rows * (h + gap) + band
        bands.push(r(y + band * 0.55))
    }
    if (facade === 'deco') for (let c = 0; c <= columns; c++) relief += `M${r(left + c * (w + gap) - gap / 2)} 0V${r(height - base)}`
    if (facade === 'cam') for (let n = r(height - base - (h + gap)); n > 2; n -= h + gap) relief += `M0 ${r(n)}H${width}`

    const roof: Roof = counts.unaired > 0 ? 'vinc' : total < 4 ? 'besik' : facade === 'deco' ? 'tac' : ROOFS[hash(id, 7) % ROOFS.length]
    const depth = r(Math.min(18, 7 + width * 0.08) * (0.7 + 0.3 * k))
    return {
        facade, roof, material: hash(id, 1) % MATERIALS, width, height, depth, rise: r(depth * 0.5),
        window: { w, h, gap }, base, lit, dark, unaired, awnings, bars, sills, bands: bands.slice(0, -1), relief, counts, total,
        at: (season, index) => spots.get(`${season}:${index}`) ?? null,
    }
}

/**
 * Sıradaki bölümün penceresi. Panelle aynı kural: yarım kalan bölüm (sonrası izlenmediyse), yoksa son izlenenin arkası,
 * o da yoksa ilk boşluk.
 */
export function nextWindow(progress: SeriesProgress, resume?: { season?: number; episode?: number }): { season: number; index: number } | null {
    const { seasons } = progress
    const lastSeen = (s: SeasonProgress) => s.marks.lastIndexOf('seen')
    if (resume?.season && resume.episode) {
        const s = seasons.find((x) => x.seasonNumber === resume.season)
        const index = resume.episode - 1 - (s?.offset ?? 0)
        const later = seasons.some((x) => x.seasonNumber > resume.season! && x.watched > 0)
        if (s && s.marks[index] === 'open' && lastSeen(s) < index && !later) return { season: s.seasonNumber, index }
    }
    const latest = seasons.findLastIndex((s) => s.watched > 0)
    const order = latest < 0 ? seasons : [...seasons.slice(latest), ...seasons.slice(0, latest)]
    for (const s of order) {
        const after = s.marks.indexOf('open', lastSeen(s) + 1)
        const index = after >= 0 ? after : s.marks.indexOf('open')
        if (index >= 0) return { season: s.seasonNumber, index }
    }
    return null
}

/** Gökteki filmler: her biri bir yıldız. Yerleri sabittir; başlığın arkasına düşen aşağı ya da sağa kayar. */
export const MAX_STARS = 600
export function stars(count: number, keepOut = { x: 58, y: 46 }): { x: number; y: number; size: number; glow: number }[] {
    return Array.from({ length: Math.min(count, MAX_STARS) }, (_, i) => {
        let x = unit(i, 11) * 100
        let y = unit(i, 23) ** 1.25 * 78
        if (x < keepOut.x && y < keepOut.y) {
            if (i % 3) x = keepOut.x + (x / keepOut.x) * (100 - keepOut.x)
            else y = keepOut.y + (y / keepOut.y) * (78 - keepOut.y)
        }
        return { x: r(x), y: r(y), size: r(0.7 + unit(i, 37) ** 4 * 1.7), glow: r(0.4 + unit(i, 41) * 0.6) }
    })
}

/** Sırayı oturum boyunca korur: işaretlenen dizi en öne sıçramaz, yeni gelen başa eklenir. */
export function keepOrder(order: string[], ids: string[]): string[] {
    const now = new Set(ids)
    const known = new Set(order)
    return [...ids.filter((id) => !known.has(id)), ...order.filter((id) => now.has(id))]
}
