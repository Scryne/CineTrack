import type { MediaRef } from '@/types'
import { yearOf } from './dates'
import type { TMDBMovieResult, TMDBSeriesResult } from './tmdb'

export type CardItem = MediaRef & { year?: string | null; score?: number | null }

export const mediaHref = (item: Pick<MediaRef, 'id' | 'type'>) => `/${item.type}/${item.id}`

export function toCard(r: TMDBMovieResult | TMDBSeriesResult, type?: MediaRef['type']): CardItem {
    const film = 'title' in r
    return {
        id: String(r.id),
        type: type ?? (film ? 'film' : 'dizi'),
        title: film ? r.title : r.name,
        posterPath: r.poster_path,
        year: yearOf(film ? r.release_date : r.first_air_date),
        // Oyu olmayan yapımın puanı 0 değil, yoktur.
        score: r.vote_count > 0 && r.vote_average > 0 ? r.vote_average : null,
    }
}
