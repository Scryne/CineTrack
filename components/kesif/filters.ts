import type { DiscoverFilters } from '@/lib/tmdb'
import type { MediaType } from '@/types'
import { genreIds, GENRES } from '@/lib/genres'

export interface ExploreState {
    type: MediaType
    genres: string[]
    from: string
    to: string
    rating: '' | '7' | '8'
    runtime: '' | 'kisa' | 'normal' | 'uzun'
    sort: NonNullable<DiscoverFilters['sortBy']>
    language: string
}

export const DEFAULTS: ExploreState = { type: 'film', genres: [], from: '', to: '', rating: '', runtime: '', sort: 'popularity', language: '' }
export const LANGUAGES: [string, string][] = [['tr', 'Türkçe'], ['en', 'İngilizce'], ['ko', 'Korece'], ['ja', 'Japonca'], ['es', 'İspanyolca'], ['fr', 'Fransızca'], ['de', 'Almanca'], ['it', 'İtalyanca']]
const SORTS = ['popularity', 'rating', 'release_date', 'revenue'] as const
const pick = <T extends string>(v: string | null, options: readonly T[]) => (options.includes(v as T) ? (v as T) : undefined)
export const isYear = (v: string) => /^(19|20)\d{2}$/.test(v)

/** Adres çubuğundaki süzgeç. Tanınmayan değer yok sayılır. */
export function readState(p: URLSearchParams): ExploreState {
    const type = pick(p.get('type'), ['film', 'dizi'] as const) ?? 'film'
    const sort = pick(p.get('sirala'), SORTS) ?? 'popularity'
    const year = (k: string) => (isYear(p.get(k) ?? '') ? p.get(k)! : '')
    return {
        type,
        genres: (p.get('tur') ?? '').split(',').filter((k) => GENRES.some((g) => g.key === k && g[type] !== undefined)),
        from: year('yil1'),
        to: year('yil2'),
        rating: pick(p.get('puan'), ['7', '8'] as const) ?? '',
        runtime: type === 'film' ? pick(p.get('sure'), ['kisa', 'normal', 'uzun'] as const) ?? '' : '',
        sort: type === 'dizi' && sort === 'revenue' ? 'popularity' : sort,
        language: LANGUAGES.some(([k]) => k === p.get('dil')) ? p.get('dil')! : '',
    }
}

export const writeState = (s: ExploreState): Record<string, string | null> => ({
    type: s.type,
    tur: s.genres.join(',') || null,
    yil1: s.from || null,
    yil2: s.to || null,
    puan: s.rating || null,
    sure: s.runtime || null,
    sirala: s.sort === 'popularity' ? null : s.sort,
    dil: s.language || null,
})

export const activeCount = (s: ExploreState) =>
    s.genres.length + [s.from || s.to, s.rating, s.runtime, s.language].filter(Boolean).length

export function toFilters(s: ExploreState, page: number): DiscoverFilters {
    const [min, max] = { '': [], kisa: [undefined, 90], normal: [90, 150], uzun: [150] }[s.runtime] as (number | undefined)[]
    return {
        genreIds: genreIds(s.genres, s.type),
        yearFrom: s.from ? Number(s.from) : undefined,
        yearTo: s.to ? Number(s.to) : undefined,
        ratingMin: s.rating ? Number(s.rating) : undefined,
        runtimeMin: min,
        runtimeMax: max,
        language: s.language || undefined,
        sortBy: s.sort,
        page,
    }
}
