import type { WatchProgress } from './db'
import { hasAired } from './dates'
import { candidateSeasons, nextInSeason, type EpisodeRef, type SeriesProgress } from './progress'
import { getSeasonDetail, type TMDBEpisode } from './tmdb'

/**
 * Sıradaki bölüm. Oynatıcıda açılıp bitmemiş bölüm varsa odur; ama ondan sonraki bir bölüm izlendiyse
 * o kayıt eskimiştir ve son izlenenin arkasındaki ilk yayınlanmış bölüm gelir.
 */
export async function findNextEpisode(
    seriesId: string,
    progress: SeriesProgress,
    watched: EpisodeRef[],
    resume?: Pick<WatchProgress, 'season' | 'episode'>,
): Promise<TMDBEpisode | null> {
    const { season, episode } = resume ?? {}
    if (
        season !== undefined &&
        episode !== undefined &&
        !watched.some((e) => (e.seasonNumber === season ? e.episodeNumber >= episode : season > 0 && e.seasonNumber > season))
    ) {
        const detail = await getSeasonDetail(seriesId, season).catch(() => null)
        const found = detail?.episodes.find((e) => e.episode_number === episode)
        if (found && hasAired(found.air_date)) return found
    }
    for (const n of candidateSeasons(progress, watched).slice(0, 4)) {
        const next = nextInSeason(await getSeasonDetail(seriesId, n), watched)
        if (next) return next
    }
    return null
}
