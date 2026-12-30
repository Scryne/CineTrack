import type { MediaType } from '@/types'

/**
 * TMDB'de film ve dizi türleri ayrı listelerdir: aksiyon filmde 28, dizide 10759'dur; korku ya da gerilim
 * dizide hiç yoktur. Tür burada anahtarla anılır, uca giden kimlik türe göre seçilir.
 */
export interface GenreDef {
    key: string
    name: string
    film?: number
    dizi?: number
}

export const GENRES: GenreDef[] = [
    { key: 'aksiyon', name: 'Aksiyon', film: 28, dizi: 10759 },
    { key: 'macera', name: 'Macera', film: 12, dizi: 10759 },
    { key: 'komedi', name: 'Komedi', film: 35, dizi: 35 },
    { key: 'dram', name: 'Dram', film: 18, dizi: 18 },
    { key: 'bilim-kurgu', name: 'Bilim kurgu', film: 878, dizi: 10765 },
    { key: 'fantastik', name: 'Fantastik', film: 14, dizi: 10765 },
    { key: 'suc', name: 'Suç', film: 80, dizi: 80 },
    { key: 'gizem', name: 'Gizem', film: 9648, dizi: 9648 },
    { key: 'gerilim', name: 'Gerilim', film: 53 },
    { key: 'korku', name: 'Korku', film: 27 },
    { key: 'romantik', name: 'Romantik', film: 10749 },
    { key: 'animasyon', name: 'Animasyon', film: 16, dizi: 16 },
    { key: 'belgesel', name: 'Belgesel', film: 99, dizi: 99 },
    { key: 'aile', name: 'Aile', film: 10751, dizi: 10751 },
    { key: 'savas', name: 'Savaş', film: 10752, dizi: 10768 },
    { key: 'tarih', name: 'Tarih', film: 36 },
    { key: 'muzik', name: 'Müzik', film: 10402 },
    { key: 'western', name: 'Western', film: 37, dizi: 37 },
    { key: 'cocuk', name: 'Çocuk', dizi: 10762 },
    { key: 'reality', name: 'Reality', dizi: 10764 },
]

export const genresFor = (type: MediaType) => GENRES.filter((g) => g[type] !== undefined)

/** Seçili anahtarlardan bu türde geçerli olan kimlikler (yinelenenler tek). */
export function genreIds(keys: string[], type: MediaType): number[] {
    const ids = GENRES.filter((g) => keys.includes(g.key)).map((g) => g[type])
    return [...new Set(ids.filter((id): id is number => id !== undefined))]
}

const COMBINED: Record<number, string> = {
    10759: 'Aksiyon ve macera',
    10765: 'Bilim kurgu ve fantastik',
    10768: 'Savaş ve politika',
    10763: 'Haber',
    10766: 'Pembe dizi',
    10767: 'Sohbet',
    10770: 'TV filmi',
}

/** TMDB bazı tür adlarını İngilizce ya da "&" ile döndürüyor; ad kimlikten okunur. */
export function genreName(genre: { id: number; name: string }): string {
    return COMBINED[genre.id] ?? GENRES.find((g) => g.film === genre.id || g.dizi === genre.id)?.name ?? genre.name
}

/** Film türü kimliğinin dizideki karşılığı (öneri sorgularında iki tür karışınca). */
export function translateGenre(id: number, to: MediaType): number | null {
    if (GENRES.some((g) => g[to] === id)) return id
    return GENRES.find((g) => g.film === id || g.dizi === id)?.[to] ?? null
}
