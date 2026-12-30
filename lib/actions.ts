import type { MediaRef } from '@/types'
import { notify, notifyError } from '@/components/ui/notify'
import * as db from './db'
import { isLocalMode } from './dataMode'
import { hasAired } from './dates'
import { STORE_EVENT } from './localClient'
import { mediaKey, type Library } from './library'
import { logger } from './logger'
import { pool } from './pool'
import { regularSeasons, seriesProgress, type EpisodeRef } from './progress'
import { getSeasonDetail, getSeriesDetail, type TMDBSeasonDetail, type TMDBSeriesDetail } from './tmdb'

/**
 * Arayüzden gelen bütün yazmalar buradan geçer: hata yutulmaz, geri alınabilen işlem "Geri al" taşır ve bütün
 * ekranlar yeni hali görür.
 */
async function write(run: () => Promise<unknown>) {
    await run()
    // Yerel istemci her yazımda olayı kendisi atar.
    if (!isLocalMode) window.dispatchEvent(new Event(STORE_EVENT))
}

async function attempt(run: () => Promise<void>): Promise<boolean> {
    try {
        if (!isLocalMode && !(await db.hasSession())) {
            notifyError('Kaydetmek için önce giriş yap.')
            return false
        }
        await run()
        return true
    } catch (error) {
        logger.error('Kayıt yazılamadı', error)
        notifyError(
            isLocalMode
                ? 'Kaydedilemedi: tarayıcı deposu dolu ya da kapalı. Hiçbir kayıt değişmedi.'
                : 'Kaydedilemedi. İnternetini denetleyip yeniden dene.'
        )
        return false
    }
}

const row = (item: MediaRef) => ({ id: item.id, type: item.type, title: item.title, posterPath: item.posterPath })

export const toggleWatchlist = (item: MediaRef, lib: Library) =>
    attempt(async () => {
        const existing = lib.watchlist.find((i) => i.type === item.type && i.id === item.id)
        if (existing) {
            await write(() => db.removeFromWatchlist(item.id, item.type))
            notify(`${item.title} listenden çıktı`, () => write(() => db.addToWatchlist({ ...row(item), addedAt: existing.addedAt })))
        } else {
            await write(() => db.addToWatchlist(row(item)))
            notify(`${item.title} izleme listende`, () => write(() => db.removeFromWatchlist(item.id, item.type)))
        }
    })

/** Dizinin yayınlanmış bölümlerinin gerçek numaraları. Sezonu alınamayan için 1..n varsayılır. */
async function airedEpisodes(series: TMDBSeriesDetail): Promise<EpisodeRef[]> {
    const progress = seriesProgress(series, [])
    const open = regularSeasons(series.seasons).filter(
        (s) => (progress.seasons.find((p) => p.seasonNumber === s.season_number)?.aired ?? 0) > 0
    )
    const { results } = await pool(open, 6, (s) => getSeasonDetail(String(series.id), s.season_number))
    return open.flatMap((s, i) => {
        const detail = results[i]
        if (detail) {
            return detail.episodes
                .filter((e) => hasAired(e.air_date))
                .map((e) => ({ seasonNumber: s.season_number, episodeNumber: e.episode_number }))
        }
        const aired = progress.seasons.find((p) => p.seasonNumber === s.season_number)?.aired ?? 0
        return Array.from({ length: aired }, (_, n) => ({ seasonNumber: s.season_number, episodeNumber: n + 1 }))
    })
}

const isMarked = (rows: EpisodeRef[], e: EpisodeRef) =>
    rows.some((r) => r.seasonNumber === e.seasonNumber && r.episodeNumber === e.episodeNumber)

async function removeEpisodes(seriesId: string, episodes: EpisodeRef[]) {
    const bySeason = new Map<number, number[]>()
    for (const e of episodes) bySeason.set(e.seasonNumber, [...(bySeason.get(e.seasonNumber) ?? []), e.episodeNumber])
    for (const [season, numbers] of bySeason) await db.removeAllEpisodesWatched(seriesId, season, numbers)
}

export const toggleWatched = (item: MediaRef, lib: Library) =>
    attempt(async () => {
        const at = lib.watchedAt.get(mediaKey(item.type, item.id))
        if (at) {
            await write(() => db.removeFromWatched(item.id, item.type))
            const kept = item.type === 'dizi' && lib.episodesBySeries.has(item.id)
            notify(
                kept ? `${item.title}: izlendi işareti kalktı, bölümler duruyor` : `${item.title}: izlendi işareti kalktı`,
                () => write(() => db.addToWatched({ ...row(item), watchedAt: at }))
            )
            return
        }
        if (item.type === 'film') {
            await write(() => db.markAsWatched(row(item)))
            notify(`${item.title} izlendi`, () => write(() => db.removeFromWatched(item.id, 'film')))
            return
        }
        // Dizide işaret, yayınlanmış bölümleri de kapsar; yayınlanmamış bölüm izlendi sayılmaz.
        let series: TMDBSeriesDetail
        try {
            series = await getSeriesDetail(item.id)
        } catch {
            notifyError('Bölüm listesi alınamadı, dizi işaretlenmedi. Yeniden dene.')
            return
        }
        const before = lib.episodesBySeries.get(item.id) ?? []
        const added = (await airedEpisodes(series)).filter((e) => !isMarked(before, e))
        await write(async () => {
            await db.markEpisodesWatched(item.id, added)
            await db.markAsWatched(row(item))
        })
        notify(added.length ? `${item.title}: ${added.length} bölüm izlendi` : `${item.title} izlendi`, () =>
            write(async () => {
                await removeEpisodes(item.id, added)
                await db.removeFromWatched(item.id, 'dizi')
            })
        )
    })

/** Bölümleri işaretler. Biten dizinin son bölümüyse dizi de izlenenlere girer. `true`: dizi tamamlandı. */
export async function markEpisodes(series: TMDBSeriesDetail, episodes: EpisodeRef[], lib: Library, message: string) {
    let finished = false
    const id = String(series.id)
    const item: MediaRef = { id, type: 'dizi', title: series.name, posterPath: series.poster_path }
    const ok = await attempt(async () => {
        const before = lib.episodesBySeries.get(id) ?? []
        const added = episodes.filter((e) => !isMarked(before, e))
        finished =
            seriesProgress(series, [...before, ...added]).finished && !lib.watchedAt.has(mediaKey('dizi', id))
        await write(async () => {
            await db.markEpisodesWatched(id, added)
            if (finished) await db.markAsWatched(item)
        })
        notify(finished ? `${series.name} tamamlandı` : message, () =>
            write(async () => {
                await removeEpisodes(id, added)
                if (finished) await db.removeFromWatched(id, 'dizi')
            })
        )
    })
    return ok && finished
}

export const unmarkEpisodes = (seriesId: string, episodes: EpisodeRef[], lib: Library, message: string) =>
    attempt(async () => {
        const removed = (lib.episodesBySeries.get(seriesId) ?? []).filter((e) => isMarked(episodes, e))
        await write(() => removeEpisodes(seriesId, removed))
        notify(message, () => write(() => db.markEpisodesWatched(seriesId, removed)))
    })

export const airedOf = (season: TMDBSeasonDetail): EpisodeRef[] =>
    season.episodes
        .filter((e) => hasAired(e.air_date))
        .map((e) => ({ seasonNumber: season.season_number, episodeNumber: e.episode_number }))

export const setRating = (item: MediaRef, value: number | null, lib: Library) =>
    attempt(async () => {
        const before = lib.rating.get(mediaKey(item.type, item.id))
        const put = (v: number | undefined | null) =>
            v ? db.addRating(item.id, item.type, v, item.title, item.posterPath) : db.removeRating(item.id, item.type)
        await write(() => put(value))
        notify(value ? `${item.title}: puanın ${value}` : `${item.title}: puanın kalktı`, () => write(() => put(before)))
    })

export const removeFromHistory = (id: string, type: MediaRef['type'], title: string, lib: Library) =>
    attempt(async () => {
        const before = lib.progress.find((p) => p.tmdbId === id && p.type === type)
        await write(() => db.removeProgress(id, type))
        notify(`${title} geçmişten çıktı`, before && (() => write(() => db.saveWatchProgress(before))))
    })

export const clearHistory = () =>
    attempt(async () => {
        await write(() => db.clearAllProgress())
        notify('Oynatıcı geçmişi temizlendi')
    })

export const createList = (name: string) => attempt(() => write(() => db.createCustomList(name)))
export const deleteList = (id: string, name: string) =>
    attempt(async () => {
        await write(() => db.deleteCustomList(id))
        notify(`${name} silindi`)
    })
export const setInList = (listId: string, item: MediaRef, on: boolean) =>
    attempt(() =>
        write(() => (on ? db.addToCustomList(listId, row(item)) : db.removeFromCustomList(listId, item.id, item.type)))
    )
export const setTag = (item: MediaRef, tag: string, on: boolean) =>
    attempt(() => write(() => (on ? db.addTag(item.id, item.type, tag) : db.removeTag(item.id, item.type, tag))))
export const saveProfile = (profile: { username?: string; avatar?: string }) =>
    attempt(() => write(() => db.saveUserProfile(profile)))
export const saveReminder = (settings: db.NotificationSettings) =>
    attempt(() => write(() => db.saveNotificationSettings(settings)))
