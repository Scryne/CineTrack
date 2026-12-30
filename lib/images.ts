/**
 * TMDB görsel yolları. Depoya yalnız ham yol ("/abc.jpg") yazılır; eski kayıtlarda tam adres
 * ("https://image.tmdb.org/t/p/w500/abc.jpg") ya da `data:` yer tutucusu olabilir, okurken ikisi de çözülür.
 */
const TMDB_IMAGE = 'https://image.tmdb.org/t/p'
const PATH_RE = /^\/[\w-]+\.(jpg|jpeg|png|svg|webp)$/i

export function imagePath(value: string | null | undefined): string | null {
    if (!value) return null
    const raw = value.startsWith('http')
        ? /^https?:\/\/image\.tmdb\.org\/t\/p\/\w+(\/[^?#]+)/.exec(value)?.[1] ?? ''
        : value
    return PATH_RE.test(raw) ? raw : null
}

const SIZES = [92, 154, 185, 342, 500, 780, 1280] as const

/** İstenen genişliği karşılayan en küçük TMDB boyu. */
export function imageUrl(path: string, width: number): string {
    const size = SIZES.find((s) => s >= width) ?? 1280
    return `${TMDB_IMAGE}/w${size}${path}`
}
