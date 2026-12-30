/**
 * Vekil uçların kötüye kullanım koruması. Bellek içi pencere sayacı: sunucusuz ortamda her örnek kendi sayacını
 * tutar, yani kesin bir kota değil, tek istemcinin uçları hortum gibi kullanmasını önleyen bir frendir.
 */
type Bucket = { start: number; count: number }
const MAX_KEYS = 5000

export function createLimiter(limit: number, windowMs: number) {
    const buckets = new Map<string, Bucket>()
    return {
        /** İzin varsa 0, yoksa kaç saniye bekleneceği. */
        check(key: string, now = Date.now()): number {
            let b = buckets.get(key)
            if (!b || now - b.start >= windowMs) {
                if (buckets.size >= MAX_KEYS) {
                    for (const [k, v] of buckets) if (now - v.start >= windowMs) buckets.delete(k)
                    if (buckets.size >= MAX_KEYS) buckets.delete(buckets.keys().next().value as string)
                }
                b = { start: now, count: 0 }
                buckets.set(key, b)
            }
            b.count++
            return b.count <= limit ? 0 : Math.max(1, Math.ceil((b.start + windowMs - now) / 1000))
        },
        reset: () => buckets.clear(),
    }
}

export type Limiter = ReturnType<typeof createLimiter>

/** Vercel `x-forwarded-for`'u kendisi yazar; istemcinin gönderdiği değer ilk sırada kalmaz. */
export function clientKey(headers: Headers): string {
    return headers.get('x-real-ip') ?? headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'yerel'
}

/** Başka bir sitenin sayfası bu uçları kendi arka ucu gibi kullanamaz. */
export function guard(headers: Headers, limiter: Limiter): Response | null {
    if (headers.get('sec-fetch-site') === 'cross-site') {
        return Response.json({ error: 'Bu uç yalnız CineTrack içinden kullanılır' }, { status: 403 })
    }
    const wait = limiter.check(clientKey(headers))
    if (wait > 0) {
        return Response.json(
            { error: 'Çok fazla istek' },
            { status: 429, headers: { 'Retry-After': String(wait), 'Cache-Control': 'no-store' } }
        )
    }
    return null
}
