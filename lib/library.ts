import type { MediaRef, MediaType } from '@/types'
import * as db from './db'
import type { RatingItem, WatchProgress, WatchedEpisode, WatchedItem, WatchlistItem } from './db'
import { dayKeyOf, isKnownDate } from './dates'

export type CustomList = {
    id: string
    name: string
    description?: string
    createdAt: string | null
    items: (MediaRef & { addedAt: string | null })[]
}
/** Listede olup henüz izlenmemiş yapım sayısı; izlenen, kullanıcı çıkarana dek listede durur ama beklemez. */
export const waitingCount = (lib: Library) => lib.watchlist.filter((i) => !lib.watchedAt.has(mediaKey(i.type, i.id))).length

export type TagRow = { tmdb_id: string; type: string; tag: string }

/** Kullanıcının arşivinin tamamı ve sık sorulan soruların hazır cevabı. */
export interface Library {
    watchlist: WatchlistItem[]
    watched: WatchedItem[]
    episodes: WatchedEpisode[]
    ratings: RatingItem[]
    progress: WatchProgress[]
    lists: CustomList[]
    tags: TagRow[]
    inList: Set<string>
    watchedAt: Map<string, string>
    rating: Map<string, number>
    episodesBySeries: Map<string, WatchedEpisode[]>
    isEmpty: boolean
}

export const mediaKey = (type: MediaType, id: string | number) => `${type}:${id}`

export type LibraryTables = Pick<
    Library,
    'watchlist' | 'watched' | 'episodes' | 'ratings' | 'progress' | 'lists' | 'tags'
>

export function indexLibrary(t: LibraryTables): Library {
    const episodesBySeries = new Map<string, WatchedEpisode[]>()
    for (const e of t.episodes) {
        const rows = episodesBySeries.get(e.seriesId)
        if (rows) rows.push(e)
        else episodesBySeries.set(e.seriesId, [e])
    }
    return {
        ...t,
        inList: new Set(t.watchlist.map((i) => mediaKey(i.type, i.id))),
        watchedAt: new Map(t.watched.map((i) => [mediaKey(i.type, i.id), i.watchedAt])),
        rating: new Map(t.ratings.map((i) => [mediaKey(i.type, i.id), i.rating])),
        episodesBySeries,
        isEmpty: [t.watchlist, t.watched, t.episodes, t.ratings, t.progress, t.lists, t.tags].every((rows) => rows.length === 0),
    }
}

export async function loadLibrary(): Promise<Library> {
    const [watchlist, watched, episodes, ratings, progress, lists, tags] = await Promise.all([
        db.getWatchlist(),
        db.getWatched(),
        db.getAllWatchedEpisodes(),
        db.getAllRatings(),
        db.getAllProgress(),
        db.getCustomLists() as Promise<CustomList[]>,
        db.getAllTags() as Promise<TagRow[]>,
    ])
    return indexLibrary({ watchlist, watched, episodes, ratings, progress, lists, tags })
}

/** Takip edilen diziler, en son dokunulan başta. */
export function trackedSeriesIds(lib: Library): string[] {
    const last = new Map<string, string>()
    const touch = (id: string, at: string) => {
        if ((last.get(id) ?? '') < at) last.set(id, at)
    }
    for (const i of lib.watchlist) if (i.type === 'dizi') touch(i.id, i.addedAt)
    for (const i of lib.watched) if (i.type === 'dizi') touch(i.id, i.watchedAt)
    for (const i of lib.progress) if (i.type === 'dizi') touch(i.tmdbId, i.updatedAt)
    for (const e of lib.episodes) touch(e.seriesId, e.watchedAt)
    return [...last].sort((a, b) => (a[1] < b[1] ? 1 : a[1] > b[1] ? -1 : 0)).map(([id]) => id)
}

/** Son izleme tarihi: bölüm ya da "izlendi" işareti. Tarihi bilinmeyenler sayılmaz. */
export function lastWatchedAt(lib: Library, seriesId: string): string | null {
    const dates = (lib.episodesBySeries.get(seriesId) ?? []).map((e) => e.watchedAt)
    const mark = lib.watchedAt.get(mediaKey('dizi', seriesId))
    if (mark) dates.push(mark)
    const known = dates.filter(isKnownDate)
    return known.length ? known.reduce((a, b) => (a > b ? a : b)) : null
}

export interface DiaryEntry {
    day: string
    type: MediaType
    id: string
    /** Dizide o gün izlenen bölümler. */
    episodes: { seasonNumber: number; episodeNumber: number }[]
}

/** Gün gün ne izlendi (tarihi bilinmeyenler girmez): filmler tek tek, bölümler dizi başına bir satırda. En yeni gün başta. */
export function diary(lib: Library): DiaryEntry[] {
    const entries = new Map<string, DiaryEntry>()
    for (const w of lib.watched) {
        // Bölümleriyle birlikte işaretlenen dizi zaten bölüm satırında görünür.
        if (w.type === 'dizi' && lib.episodesBySeries.has(w.id)) continue
        const day = isKnownDate(w.watchedAt) && dayKeyOf(w.watchedAt)
        if (day) entries.set(`${day}|${w.type}|${w.id}`, { day, type: w.type, id: w.id, episodes: [] })
    }
    for (const e of lib.episodes) {
        const day = isKnownDate(e.watchedAt) && dayKeyOf(e.watchedAt)
        if (!day) continue
        const key = `${day}|dizi|${e.seriesId}`
        const entry = entries.get(key) ?? { day, type: 'dizi' as const, id: e.seriesId, episodes: [] }
        entry.episodes.push({ seasonNumber: e.seasonNumber, episodeNumber: e.episodeNumber })
        entries.set(key, entry)
    }
    return [...entries.values()].sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0))
}

/** "S2 B5" ya da "S2 B5–B8"; sezonlar karışıksa "6 bölüm". */
export function episodesLabel(episodes: { seasonNumber: number; episodeNumber: number }[]): string {
    if (episodes.length === 0) return 'Dizi'
    const seasons = new Set(episodes.map((e) => e.seasonNumber))
    if (seasons.size > 1) return `${episodes.length} bölüm`
    const numbers = [...new Set(episodes.map((e) => e.episodeNumber))].sort((a, b) => a - b)
    const s = episodes[0].seasonNumber
    if (numbers.length === 1) return `S${s} B${numbers[0]}`
    const contiguous = numbers[numbers.length - 1] - numbers[0] === numbers.length - 1
    return contiguous ? `S${s} B${numbers[0]}–B${numbers[numbers.length - 1]}` : `S${s}, ${numbers.length} bölüm`
}

/** Yerel kayıtlardan künye; hiçbirinde yoksa null (bölüm satırları ad taşımaz). */
export function findRef(lib: Library, type: MediaType, id: string): MediaRef | null {
    const row =
        [...lib.watched, ...lib.watchlist, ...lib.ratings].find((i) => i.type === type && i.id === id) ?? null
    if (row) return { id, type, title: row.title, posterPath: row.posterPath }
    const p = lib.progress.find((i) => i.type === type && i.tmdbId === id)
    return p ? { id, type, title: p.title, posterPath: p.posterPath } : null
}
