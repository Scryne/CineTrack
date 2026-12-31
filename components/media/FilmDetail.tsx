'use client'
import { getMovieDetail } from '@/lib/tmdb'
import type { MediaRef } from '@/types'
import { formatDate, formatMinutes, yearOf } from '@/lib/dates'
import { genreName } from '@/lib/genres'
import { useAsync } from '@/hooks/useAsync'
import { useLibrary } from '@/hooks/useLibrary'
import { Cast, DetailFallback, FactsCard, findTrailer, HeadTitle, MetaLine, Providers, Scores, Trailer } from './Detail'
import { MediaActions } from './MediaActions'
import { OpenAir } from './OpenAir'
import { Poster } from './Poster'

export function FilmDetail({ id }: { id: string }) {
    const { data: film, error, reload } = useAsync(`film:${id}`, () => getMovieDetail(id))
    const { data: lib } = useLibrary()
    if (!film) return <DetailFallback error={error} onRetry={reload} />
    const item: MediaRef = { id, type: 'film', title: film.title, posterPath: film.poster_path }
    const started = lib?.progress.some((p) => p.type === 'film' && p.tmdbId === id)
    return (
        <>
            <OpenAir image={film.backdrop_path} title={film.title} watched={lib?.watchedAt.has(`film:${id}`) ?? false} rating={lib?.rating.get(`film:${id}`)} head={
                <div className="flex gap-5">
                    <Poster path={film.poster_path} title={film.title} sizes="130px" className="w-24 shrink-0 self-start shadow-window sm:w-32" />
                    <div className="min-w-0 self-end">
                        <HeadTitle title={film.title} original={film.original_title} tagline={film.tagline} />
                        <MetaLine parts={['Film', yearOf(film.release_date), formatMinutes(film.runtime), film.genres.map(genreName).join(', ')]} />
                    </div>
                </div>
            }>
                <Scores average={film.vote_average} votes={film.vote_count} imdbId={film.imdb_id} />
                <MediaActions item={item} play={{ href: `/izle/film/${id}`, label: started ? 'Devam et' : 'İzle' }} />
                <p className="mt-5 max-w-prose leading-relaxed">{film.overview || 'Bu film için henüz özet yok.'}</p>
            </OpenAir>
            <div className="page mt-10 flex flex-col gap-14 sm:mt-14">
                <div className="vitrinler">
                    <FactsCard rows={[['Çıkış tarihi', formatDate(film.release_date)], ['Süre', formatMinutes(film.runtime)], ['Özgün ad', film.original_title]]} />
                    <Providers id={id} type="film" />
                    <Trailer video={findTrailer(film.videos?.results)} image={film.backdrop_path} title={film.title} />
                </div>
                <Cast cast={film.credits?.cast} />
            </div>
        </>
    )
}
