import type { NextRequest } from 'next/server'
import { createLimiter, guard } from '@/lib/rateLimit'
import { handleSubtitlesRequest } from '@/lib/subtitlesServer'

// İndirme kotası hesaba bağlı ve küçük; tek istemci onu bitiremesin.
const limiter = createLimiter(40, 60_000)

/** OpenSubtitles arama ve indirme vekili; ayrıntı lib/subtitlesServer.ts'te. */
export function GET(request: NextRequest) {
    return guard(request.headers, limiter) ?? handleSubtitlesRequest(request.url)
}
