import { Source } from '@/types/player'

// ============ KAYNAK TANIMLARI ============

const SOURCES: Source[] = [
    {
        id: 'autoembed',
        name: 'Kaynak 1',
        getMovieUrl: (id) => `https://autoembed.co/movie/tmdb/${id}`,
        getEpisodeUrl: (id, s, e) => `https://autoembed.co/tv/tmdb/${id}-${s}-${e}`,
        isAvailable: true,
    },
    {
        id: 'smashystream',
        name: 'Kaynak 2',
        getMovieUrl: (id) => `https://player.smashy.stream/movie/${id}`,
        getEpisodeUrl: (id, s, e) => `https://player.smashy.stream/tv/${id}?s=${s}&e=${e}`,
        isAvailable: true,
    },
    {
        id: 'vidsrc-net',
        name: 'Kaynak 3',
        getMovieUrl: (id) => `https://vidsrc.net/embed/movie?tmdb=${id}`,
        getEpisodeUrl: (id, s, e) => `https://vidsrc.net/embed/tv?tmdb=${id}&season=${s}&episode=${e}`,
        isAvailable: true,
    },
    {
        id: 'multiembed',
        name: 'Kaynak 4',
        getMovieUrl: (id) => `https://multiembed.mov/directstream.php?video_id=${id}&tmdb=1`,
        getEpisodeUrl: (id, s, e) => `https://multiembed.mov/directstream.php?video_id=${id}&tmdb=1&s=${s}&e=${e}`,
        isAvailable: true,
    },
]

export default SOURCES

// ============ EMBED URL YARDIMCILARI ============

export function getMovieEmbedUrl(tmdbId: string, sourceIndex: number): string {
    if (sourceIndex < 0 || sourceIndex >= SOURCES.length) {
        return SOURCES[0].getMovieUrl(tmdbId);
    }
    return SOURCES[sourceIndex].getMovieUrl(tmdbId)
}

export function getEpisodeEmbedUrl(tmdbId: string, season: number, episode: number, sourceIndex: number): string {
    if (sourceIndex < 0 || sourceIndex >= SOURCES.length) {
        return SOURCES[0].getEpisodeUrl(tmdbId, season, episode);
    }
    return SOURCES[sourceIndex].getEpisodeUrl(tmdbId, season, episode)
}

// ============ UYUMLULUK (PlayerControls) ============

export async function checkSourceAvailability(sourceId: string): Promise<boolean> {
    if (typeof window === 'undefined') return true

    if (isSourceBlocked(sourceId)) return false

    const cacheKey = `source_health_${sourceId}`
    const cached = sessionStorage.getItem(cacheKey)

    if (cached) {
        try {
            const data = JSON.parse(cached)
            if (data.expiry > Date.now()) {
                return data.available
            }
        } catch { /* ignore */ }
    }

    try {
        const source = SOURCES.find(s => s.id === sourceId)
        if (!source) return false

        const url = new URL(source.getMovieUrl('1'))
        await fetch(url.origin, { method: 'HEAD', mode: 'no-cors' })

        const expiry = Date.now() + 30 * 60 * 1000
        sessionStorage.setItem(cacheKey, JSON.stringify({ available: true, expiry }))
        return true
    } catch {
        const expiry = Date.now() + 30 * 60 * 1000
        sessionStorage.setItem(cacheKey, JSON.stringify({ available: false, expiry }))
        return false
    }
}

// ============ X-FRAME-OPTIONS ENGELLİ KAYNAK YÖNETİMİ ============

/**
 * Bir kaynağı 1 saat süreyle engelli olarak işaretler (X-Frame-Options hatası vb.)
 */
export function markSourceBlocked(sourceId: string): void {
    if (typeof window === 'undefined') return
    const key = `source_blocked_${sourceId}`
    const expiry = Date.now() + 60 * 60 * 1000 // 1 saat
    sessionStorage.setItem(key, expiry.toString())
}

/**
 * Kaynağın şu anda engelli olup olmadığını kontrol eder.
 */
export function isSourceBlocked(sourceId: string): boolean {
    if (typeof window === 'undefined') return false
    const key = `source_blocked_${sourceId}`
    const expiryStr = sessionStorage.getItem(key)
    if (!expiryStr) return false

    const expiry = parseInt(expiryStr, 10)
    if (isNaN(expiry)) return false

    if (Date.now() > expiry) {
        sessionStorage.removeItem(key)
        return false
    }
    return true
}
