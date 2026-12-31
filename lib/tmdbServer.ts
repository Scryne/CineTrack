/**
 * TMDB çağrısının sunucu tarafı: /api/tmdb vekili ve sayfa başlıkları (generateMetadata) buradan geçer.
 *
 * Anahtar yalnız sunucuda okunur. `TMDB_API_KEY` tercih edilir; eski `NEXT_PUBLIC_TMDB_KEY` adı da çalışır.
 */
const TMDB_BASE = 'https://api.themoviedb.org/3'
const RELAY_BASE = 'https://api.codetabs.com/v1/proxy/?quest='
const FETCH_TIMEOUT_MS = 4000

const getKey = () => process.env.TMDB_API_KEY || process.env.NEXT_PUBLIC_TMDB_KEY || ''

// Yalnız lib/tmdb.ts'in çağırdığı uçlar. Oraya uç eklenirse buraya da eklenir, yoksa istek 400 döner.
const ALLOWED_ENDPOINTS: RegExp[] = [
    /^\/search\/multi$/,
    /^\/trending\/(movie|tv|all)\/week$/,
    /^\/discover\/(movie|tv)$/,
    /^\/movie\/upcoming$/,
    /^\/tv\/airing_today$/,
    /^\/(movie|tv|person)\/\d{1,10}$/,
    /^\/tv\/\d{1,10}\/external_ids$/,
    /^\/tv\/\d{1,10}\/season\/\d{1,3}$/,
    /^\/(movie|tv)\/\d{1,10}\/(similar|recommendations)$/,
    /^\/(movie|tv)\/\d{1,10}\/watch\/providers$/,
]

// Yalnız bu parametreler geçer. `api_key` dışarıdan verilemez; bilinmeyen parametreyle önbellek delinemez.
const DATE = /^\d{4}-\d{2}-\d{2}$/
const NUMBER = /^\d{1,5}(\.\d)?$/
const ALLOWED_PARAMS: Record<string, RegExp> = {
    language: /^[a-z]{2}(-[A-Z]{2})?$/,
    query: /^[\s\S]{1,120}$/,
    page: /^([1-9]\d?|[1-4]\d\d|500)$/,
    append_to_response: /^(credits,videos(,release_dates)?|release_dates|combined_credits)$/,
    region: /^[A-Z]{2}$/,
    timezone: /^[A-Za-z]+\/[A-Za-z_]+$/,
    sort_by: /^(popularity|vote_average|primary_release_date|first_air_date|revenue)\.(asc|desc)$/,
    with_genres: /^\d{1,6}([,|]\d{1,6}){0,19}$/,
    with_original_language: /^[a-z]{2}$/,
    'vote_average.gte': NUMBER,
    'vote_count.gte': NUMBER,
    'with_runtime.gte': NUMBER,
    'with_runtime.lte': NUMBER,
    'primary_release_date.gte': DATE,
    'primary_release_date.lte': DATE,
    'first_air_date.gte': DATE,
    'first_air_date.lte': DATE,
}

export type TmdbResult = { status: number; data: unknown }

async function getJson(url: string): Promise<TmdbResult> {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
    try {
        const res = await fetch(url, { signal: controller.signal })
        return { status: res.status, data: res.ok ? await res.json() : null }
    } finally {
        clearTimeout(timer)
    }
}

/** İsteği denetler ve TMDB'ye iletir. Anahtar hiçbir yanıtta ya da günlükte yer almaz. */
export async function callTmdb(input: URLSearchParams): Promise<TmdbResult> {
    const endpoint = input.get('endpoint') ?? ''
    if (!ALLOWED_ENDPOINTS.some((p) => p.test(endpoint))) {
        return { status: 400, data: { error: 'Bu uca izin yok' } }
    }
    const params = new URLSearchParams()
    for (const [name, value] of input) {
        if (name === 'endpoint') continue
        if (!Object.hasOwn(ALLOWED_PARAMS, name) || !ALLOWED_PARAMS[name].test(value) || params.has(name)) {
            return { status: 400, data: { error: 'Geçersiz parametre' } }
        }
        params.set(name, value)
    }
    const key = getKey()
    if (!key) return { status: 503, data: { error: 'TMDB anahtarı tanımlı değil' } }
    params.set('api_key', key)
    const url = `${TMDB_BASE}${endpoint}?${params}`

    let result: TmdbResult | null = null
    try {
        result = await getJson(url)
    } catch {
        // Bağlantı kurulamadı (ör. sağlayıcının TMDB engeli). Yalnız bu durumda yedek yola gidilir; TMDB'nin
        // kendi yanıtı (404, 401, 429) yedeğe taşınmaz.
    }
    if (!result) {
        try {
            result = await getJson(`${RELAY_BASE}${encodeURIComponent(url)}`)
        } catch {
            return { status: 502, data: { error: 'TMDB yanıt vermiyor' } }
        }
    }
    if (result.data !== null) return result
    // Anahtar sorunu (401/403) kullanıcının hatası değil; sunucu hatası olarak görünür.
    const status = result.status === 404 || result.status === 429 ? result.status : 502
    return { status, data: { error: status === 404 ? 'Kayıt yok' : 'TMDB isteği karşılanmadı' } }
}

/** Sayfa başlığı için kısa bilgi; ulaşılamazsa null (sayfa yine açılır). */
export async function getMeta(kind: 'movie' | 'tv' | 'person', id: string) {
    if (!/^\d{1,10}$/.test(id)) return null
    const { status, data } = await callTmdb(new URLSearchParams({ endpoint: `/${kind}/${id}`, language: 'tr-TR' }))
    if (status !== 200 || !data) return null
    const d = data as Record<string, string | null | undefined>
    return {
        title: d.title ?? d.name ?? '',
        year: (d.release_date ?? d.first_air_date ?? '').slice(0, 4) || null,
        description: d.overview || d.biography || null,
        image: d.backdrop_path ?? d.profile_path ?? d.poster_path ?? null,
    }
}
