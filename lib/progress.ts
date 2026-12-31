import type { TMDBEpisode, TMDBSeasonDetail, TMDBSeriesDetail } from './tmdb'
import { hasAired } from './dates'

export type EpisodeRef = { seasonNumber: number; episodeNumber: number }

/** Bir bölümün durumu: izlendi, yayınlandı ama izlenmedi, yayınlanmadı. */
export type Mark = 'seen' | 'open' | 'unaired'

export interface SeasonProgress {
    seasonNumber: number
    name: string
    total: number
    /** Yayınlanan bölüm sayısı. */
    aired: number
    watched: number
    /** Bölüm bölüm durum, bölüm sırasıyla: 3. bölüm izlendiyse üçüncü öge izlendi. */
    marks: Mark[]
    /** İlk bölümden önceki numara: numarası sezonlar arasında süren dizide 0 değildir. */
    offset?: number
}

export interface SeriesProgress {
    seasons: SeasonProgress[]
    total: number
    aired: number
    watched: number
    remaining: number
    /** Yayını bitti ve hepsi izlendi. */
    finished: boolean
    /** Yayınlanan her şey izlendi ama dizi sürüyor. */
    caughtUp: boolean
}

type SeriesLike = Pick<TMDBSeriesDetail, 'seasons' | 'status' | 'last_episode_to_air'>

export const isOver = (status: string | undefined) => status === 'Ended' || status === 'Canceled'

/** Özel bölümler (sezon 0) ilerlemeye girmez. */
export const regularSeasons = <T extends { season_number: number; episode_count: number }>(seasons: T[]): T[] =>
    seasons.filter((s) => s.season_number > 0 && s.episode_count > 0)

/**
 * Sezonun ilk bölümünden önceki numara. Çoğu dizide 0; bazı animelerde numara sezonlar arasında sürer (21. sezonun ilk
 * bölümü 892). Bunu bölüm sayısını aşan bir numara ele verir; o zaman önceki sezonların toplamı kullanılır.
 */
function numberOffset(series: SeriesLike, season: SeriesLike['seasons'][number], seen: number[]): number {
    const last = series.last_episode_to_air
    const numbers = last?.season_number === season.season_number ? [...seen, last.episode_number] : seen
    const [low, high] = [Math.min(...numbers), Math.max(...numbers)]
    if (!numbers.length || high <= season.episode_count) return 0
    const before = regularSeasons(series.seasons)
        .filter((s) => s.season_number < season.season_number)
        .reduce((n, s) => n + s.episode_count, 0)
    return low > before && high <= before + season.episode_count ? before : Math.max(0, Math.min(low - 1, high - season.episode_count))
}

function airedCount(series: SeriesLike, season: SeriesLike['seasons'][number], offset: number, today: Date): number {
    const last = series.last_episode_to_air
    if (!last) {
        // Eski yanıtlarda alan yok: biten dizide hepsi, sürende tarihi gelmiş sezonlar yayınlanmış sayılır.
        return isOver(series.status) || hasAired(season.air_date, today) ? season.episode_count : 0
    }
    if (last.season_number === 0) return hasAired(season.air_date, today) ? season.episode_count : 0
    if (season.season_number < last.season_number) return season.episode_count
    if (season.season_number > last.season_number) return 0
    return Math.min(last.episode_number - offset, season.episode_count)
}

export function seriesProgress(series: SeriesLike, watched: EpisodeRef[], today = new Date()): SeriesProgress {
    const bySeason = new Map<number, Set<number>>()
    for (const e of watched) {
        if (e.seasonNumber <= 0) continue
        const set = bySeason.get(e.seasonNumber) ?? new Set<number>()
        set.add(e.episodeNumber)
        bySeason.set(e.seasonNumber, set)
    }
    const seasons = regularSeasons(series.seasons ?? []).map((s): SeasonProgress => {
        const seen = [...(bySeason.get(s.season_number) ?? [])]
        const offset = numberOffset(series, s, seen)
        const aired = airedCount(series, s, offset, today)
        const marks = Array.from({ length: s.episode_count }, (_, i): Mark => (i < aired ? 'open' : 'unaired'))
        const outside: number[] = []
        for (const n of seen) {
            if (n - offset >= 1 && n - offset <= marks.length) marks[n - offset - 1] = 'seen'
            else outside.push(n)
        }
        // TMDB sezonu yeniden numaraladıysa eski işaret kaybolmaz; ilk boş yere düşer.
        for (let i = 0; outside.length && i < marks.length; i++) {
            if (marks[i] === 'seen') continue
            marks[i] = 'seen'
            outside.pop()
        }
        return {
            seasonNumber: s.season_number,
            name: s.name,
            total: s.episode_count,
            // Yayınlanmadan işaretlenen bölüm de yayınlanmış sayılır.
            aired: marks.filter((m) => m !== 'unaired').length,
            watched: marks.filter((m) => m === 'seen').length,
            marks,
            offset,
        }
    })
    const sum = (k: 'total' | 'aired' | 'watched') => seasons.reduce((n, s) => n + s[k], 0)
    const [total, aired, seen] = [sum('total'), sum('aired'), sum('watched')]
    const done = aired > 0 && seen >= aired
    return {
        seasons,
        total,
        aired,
        watched: seen,
        remaining: Math.max(aired - seen, 0),
        finished: done && isOver(series.status),
        caughtUp: done && !isOver(series.status),
    }
}

/**
 * Sıradaki bölümün aranacağı sezonlar, öncelik sırasıyla: önce en ileride izlenen sezon ve sonrası,
 * orada kalmadıysa geride bırakılan boşluklar.
 */
export function candidateSeasons(progress: SeriesProgress, watched: EpisodeRef[]): number[] {
    const furthest = Math.max(0, ...watched.filter((e) => e.seasonNumber > 0).map((e) => e.seasonNumber))
    const open = progress.seasons.filter((s) => s.watched < s.aired).map((s) => s.seasonNumber)
    return [...open.filter((n) => n >= furthest), ...open.filter((n) => n < furthest)]
}

/** Sezon içinde sıradaki yayınlanmış bölüm: önce son izlenenin arkası, yoksa ilk boşluk. */
export function nextInSeason(season: TMDBSeasonDetail, watched: EpisodeRef[], today = new Date()): TMDBEpisode | null {
    const seen = new Set(watched.filter((e) => e.seasonNumber === season.season_number).map((e) => e.episodeNumber))
    const furthest = Math.max(0, ...seen)
    const open = season.episodes.filter((e) => !seen.has(e.episode_number) && hasAired(e.air_date, today))
    return open.find((e) => e.episode_number > furthest) ?? open[0] ?? null
}

/** Oynatıcı gezinmesi: komşu bölüm. Sezon verisi yalnız `seasonNumber`'a aitse kullanılır. */
export function neighbours(
    series: Pick<TMDBSeriesDetail, 'seasons'>,
    season: TMDBSeasonDetail | null,
    seasonNumber: number,
    episodeNumber: number,
): { prev: EpisodeRef | null; next: EpisodeRef | null } {
    const numbers =
        season?.season_number === seasonNumber
            ? season.episodes.map((e) => e.episode_number).sort((a, b) => a - b)
            : []
    const seasons = regularSeasons(series.seasons ?? [])
    const before = numbers.filter((n) => n < episodeNumber)
    const after = numbers.filter((n) => n > episodeNumber)
    const nextSeason = seasons.find((s) => s.season_number === seasonNumber + 1)
    const prevSeason = seasons.find((s) => s.season_number === seasonNumber - 1)
    return {
        prev: before.length
            ? { seasonNumber, episodeNumber: before[before.length - 1] }
            : prevSeason
              ? { seasonNumber: prevSeason.season_number, episodeNumber: prevSeason.episode_count }
              : null,
        next: after.length
            ? { seasonNumber, episodeNumber: after[0] }
            : numbers.length && nextSeason && hasAired(nextSeason.air_date)
              ? { seasonNumber: nextSeason.season_number, episodeNumber: 1 }
              : null,
    }
}

/** TMDB adı olmayan bölüme "153. Bölüm" yazıyor; S22 B153'ün yanında tekrar olmasın. */
export const episodeName = (name: string | undefined) => {
    // "3. Bölüm: Adı" yazan kaynakta numara zaten yanında durur, yinelenmez.
    const own = name?.trim().replace(/^(\d+\.\s*bölüm|bölüm\s*\d+|episode\s*\d+)\s*[:–-]\s*(?=\S)/i, '') ?? ''
    return /^(\d+\.\s*bölüm|bölüm\s*\d+|episode\s*\d+)\s*[:–-]?$/i.test(own) ? '' : own
}
