import type { NextRequest } from 'next/server'
import { createLimiter, guard } from '@/lib/rateLimit'
import { callTmdb } from '@/lib/tmdbServer'

// Dolu bir arşivde ana sayfa 40-60 istek atar; sınır bunun üstünde, hortumun altında.
const limiter = createLimiter(400, 60_000)

// Tarayıcıya da 5 dk taze ömür: yalnız s-maxage + stale-while-revalidate verilince tarayıcı yanıtı hemen bayat
// sayıp her sayfa açılışında aynı uçlara yeniden istek atıyordu (2026-11-13 ölçümü).
const CACHE_CONTROL = 'public, max-age=300, s-maxage=3600, stale-while-revalidate=7200'

export async function GET(request: NextRequest) {
    const blocked = guard(request.headers, limiter)
    if (blocked) return blocked
    const { status, data } = await callTmdb(request.nextUrl.searchParams)
    return Response.json(data, {
        status,
        headers: { 'Cache-Control': status === 200 ? CACHE_CONTROL : 'no-store' },
    })
}
