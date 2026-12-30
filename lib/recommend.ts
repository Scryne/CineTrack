import type { MediaRef } from '@/types'
import type { Library } from './library'
import { mediaKey } from './library'
import { pool } from './pool'
import { getRecommendations } from './tmdb'
import { toCard, type CardItem } from './cards'

/** Daha önce izlenen ve listede olan yapımlar öneride görünmez. */
export const isKnown = (lib: Library, item: Pick<CardItem, 'id' | 'type'>) => {
    const key = mediaKey(item.type, item.id)
    return lib.watchedAt.has(key) || lib.inList.has(key) || (item.type === 'dizi' && lib.episodesBySeries.has(item.id))
}

export function uniqueCards(items: CardItem[]): CardItem[] {
    const seen = new Set<string>()
    return items.filter((i) => {
        const key = mediaKey(i.type, i.id)
        return !seen.has(key) && seen.add(key)
    })
}

/** 7 ve üstü puanlılar, yoksa son izlenenler: önerinin çıkış noktası. */
export function seeds(lib: Library, count = 3): MediaRef[] {
    const liked = lib.ratings.filter((r) => r.rating >= 7)
    return (liked.length ? liked : lib.watched).slice(0, count)
}

/** Çıkış noktalarının önerileri sırayla karıştırılır; tek bir yapım satırı doldurmaz. */
export async function personalPicks(lib: Library): Promise<CardItem[]> {
    const { results } = await pool(seeds(lib), 3, async (s) => (await getRecommendations(s.id, s.type)).map((r) => toCard(r, s.type)))
    const rows = results.map((r) => (r ?? []).filter((i) => !isKnown(lib, i)))
    const mixed = Array.from({ length: Math.max(0, ...rows.map((r) => r.length)) }, (_, i) => rows.flatMap((r) => r[i] ?? [])).flat()
    return uniqueCards(mixed).slice(0, 18)
}
