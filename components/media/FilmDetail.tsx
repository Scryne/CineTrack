'use client'
import { getMovieDetail } from '@/lib/tmdb'
import type { MediaRef } from '@/types'
import { formatDate, formatMinutes, yearOf } from '@/lib/dates'
import { genreName } from '@/lib/genres'
import { useAsync } from '@/hooks/useAsync'
import { useLibrary } from '@/hooks/useLibrary'
import { Cast, DetailFallback, DetailHead, Facts, findTrailer, MetaLine, Providers, Scores, Trailer } from './Detail'
import { MediaActions } from './MediaActions'

export function FilmDetail({ id }: { id: string }) {
    const { data: film, error, reload } = useAsync(`film:${id}`, () => getMovieDetail(id))
    const { data: lib } = useLibrary()
    if (!film) return <DetailFallback error={error} onRetry={reload} />
    const item: MediaRef = { id, type: 'film', title: film.title, posterPath: film.poster_path }
    const started = lib?.progress.some((p) => p.type === 'film' && p.tmdbId === id)
    return (
        <div className="page flex flex-col gap-14 py-8 sm:py-12">
            <DetailHead item={item} original={film.original_title} tagline={film.tagline}>
                <MetaLine parts={['Film', yearOf(film.release_date), formatMinutes(film.runtime), film.genres.map(genreName).join(', ')]} />
                <Scores average={film.vote_average} votes={film.vote_count} imdbId={film.imdb_id} />
                <MediaActions item={item} play={{ href: `/izle/film/${id}`, label: started ? 'Devam et' : 'İzle' }} />
                <p className="mt-6 max-w-prose text-[1.0625rem] leading-relaxed text-ink-soft">{film.overview || 'Bu film için henüz özet yok.'}</p>
            </DetailHead>
            <div className="grid gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:gap-14">
                <Trailer video={findTrailer(film.videos?.results)} image={film.backdrop_path} title={film.title} />
                <div className="flex flex-col gap-10">
                    <Facts rows={[['Çıkış tarihi', formatDate(film.release_date)], ['Süre', formatMinutes(film.runtime)], ['Özgün ad', film.original_title]]} />
                    <Providers id={id} type="film" />
                </div>
            </div>
            <Cast cast={film.credits?.cast} />
        </div>
    )
}
