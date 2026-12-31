import type { WatchedEpisode, WatchedItem } from './db'
import { isKnownDate } from './dates'
import { genreName } from './genres'

export const DEFAULT_EPISODE_MINUTES = 45

export interface FilmInfo { runtime: number | null; genres: { id: number; name: string }[] }
export interface SeriesInfo { episodeMinutes: number; genres: { id: number; name: string }[] }

export interface WatchStats {
    films: number
    series: number
    episodes: number
    minutes: number
    /** Süre bütün yapımların bilgisiyle mi, yoksa ortalamayla tamamlanarak mı hesaplandı? */
    estimated: boolean
    genres: { name: string; count: number }[]
}

/**
 * İzleme süresi ve tür zevki. Bilgisi alınamayan film, alınanların ortalamasıyla sayılır; bölümler kendi dizisinin
 * süresiyle, bilinmiyorsa 45 dakikayla.
 */
export function computeStats(
    watched: WatchedItem[],
    episodes: WatchedEpisode[],
    films: Map<string, FilmInfo>,
    series: Map<string, SeriesInfo>,
): WatchStats {
    const filmItems = watched.filter((w) => w.type === 'film')
    const seriesIds = new Set([
        ...watched.filter((w) => w.type === 'dizi').map((w) => w.id),
        ...episodes.map((e) => e.seriesId),
    ])
    const known = filmItems.map((f) => films.get(f.id)?.runtime ?? 0).filter((m) => m > 0)
    const average = known.length ? known.reduce((a, b) => a + b, 0) / known.length : 0
    const filmMinutes = known.reduce((a, b) => a + b, 0) + average * (filmItems.length - known.length)
    const regular = episodes.filter((e) => e.seasonNumber > 0)
    const episodeMinutes = regular.reduce(
        (sum, e) => sum + (series.get(e.seriesId)?.episodeMinutes ?? DEFAULT_EPISODE_MINUTES),
        0,
    )
    const counts = new Map<string, number>()
    for (const g of [
        ...filmItems.flatMap((f) => films.get(f.id)?.genres ?? []),
        ...[...seriesIds].flatMap((id) => series.get(id)?.genres ?? []),
    ]) {
        counts.set(genreName(g), (counts.get(genreName(g)) ?? 0) + 1)
    }
    return {
        films: filmItems.length,
        series: seriesIds.size,
        episodes: regular.length,
        minutes: Math.round(filmMinutes + episodeMinutes),
        estimated: known.length < filmItems.length || regular.some((e) => !series.has(e.seriesId)),
        genres: [...counts]
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'tr')),
    }
}

/** Yalnız verilen yılın kayıtları (yerel saatle). Tarihi bilinmeyen hiçbir yıla yazılmaz. */
/**
 * Özeti çıkarılacak yıl. Ocakta geçen yılın özetine bakılır (yeni yıl henüz boştur); öteki aylarda bu yılın, onda kayıt
 * yoksa kayıt olan son yılın.
 */
export function reviewYear(watched: WatchedItem[], episodes: WatchedEpisode[], now = new Date()): number {
    const years = new Set([...watched, ...episodes].filter((x) => isKnownDate(x.watchedAt)).map((x) => new Date(x.watchedAt).getFullYear()))
    const year = now.getFullYear()
    if (now.getMonth() === 0 && years.has(year - 1)) return year - 1
    return years.has(year) || !years.size ? year : Math.max(...years)
}

export function inYear(watched: WatchedItem[], episodes: WatchedEpisode[], year: number) {
    const of = (iso: string) => isKnownDate(iso) && new Date(iso).getFullYear() === year
    return { watched: watched.filter((w) => of(w.watchedAt)), episodes: episodes.filter((e) => of(e.watchedAt)) }
}

/** On iki ayın her birinde izlenen film + bölüm sayısı. */
export function monthlyCounts(watched: WatchedItem[], episodes: WatchedEpisode[]): number[] {
    const months = new Array<number>(12).fill(0)
    for (const w of watched) if (w.type === 'film' && isKnownDate(w.watchedAt)) months[new Date(w.watchedAt).getMonth()]++
    for (const e of episodes) if (isKnownDate(e.watchedAt)) months[new Date(e.watchedAt).getMonth()]++
    return months
}

/** Tarihi bilinmediği için yıla ve aylara yazılmayan film + bölüm sayısı. */
export const undatedCount = (watched: WatchedItem[], episodes: WatchedEpisode[]) =>
    watched.filter((w) => w.type === 'film' && !isKnownDate(w.watchedAt)).length + episodes.filter((e) => !isKnownDate(e.watchedAt)).length
