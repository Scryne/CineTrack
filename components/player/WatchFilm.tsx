'use client'
import { useCallback, useState } from 'react'
import type { MediaRef } from '@/types'
import { toggleWatchlist } from '@/lib/actions'
import { toCard } from '@/lib/cards'
import { formatMinutes, yearOf } from '@/lib/dates'
import { genreName } from '@/lib/genres'
import { mediaKey } from '@/lib/library'
import { getMovieEmbedUrl } from '@/lib/sources'
import { getMovieDetail, getSimilar, type TMDBMovieDetail } from '@/lib/tmdb'
import { useAsync } from '@/hooks/useAsync'
import { useLibrary } from '@/hooks/useLibrary'
import { Cast, DetailFallback } from '@/components/media/Detail'
import { PosterCard } from '@/components/media/PosterCard'
import { RatingInput } from '@/components/media/RatingInput'
import { Row, RowItem } from '@/components/ui/Row'
import { Controls } from './Controls'
import { Player } from './Player'
import { useSources } from './useSources'
import { useSubtitles } from './useSubtitles'
import { useWatchSession } from './useWatchSession'
import { ResumeNote, WatchActions, WatchBar, WatchShell } from './WatchParts'

export function WatchFilm({ id }: { id: string }) {
    const { data, error, reload } = useAsync(`film:${id}`, () => getMovieDetail(id))
    return <WatchShell>{data ? <Film id={id} film={data} /> : <DetailFallback error={error} onRetry={reload} />}</WatchShell>
}

function Film({ id, film }: { id: string; film: TMDBMovieDetail }) {
    const item: MediaRef = { id, type: 'film', title: film.title, posterPath: film.poster_path }
    const { data: lib } = useLibrary()
    const sources = useSources()
    const subtitles = useSubtitles({ tmdbId: id, type: 'film' })
    const [loaded, setLoaded] = useState(false)
    const onLoaded = useCallback(() => setLoaded(true), [])
    const before = useWatchSession(
        { tmdbId: id, type: 'film', title: film.title, posterPath: film.poster_path, backdropPath: film.backdrop_path ?? undefined, duration: film.runtime ?? undefined },
        loaded && !sources.allFailed
    )
    const { data: similar } = useAsync(`benzer-film:${id}`, () => getSimilar(id, 'film'))
    return (
        <>
            <WatchBar back={`/film/${id}`} title={film.title} sub={[yearOf(film.release_date), formatMinutes(film.runtime)].filter(Boolean).join(' · ')} />
            <div className="mx-auto max-w-page lg:px-8">
                <Player url={getMovieEmbedUrl(id, sources.index)} title={film.title} sources={sources} subtitles={subtitles} onLoaded={onLoaded} listed={lib?.inList.has(mediaKey('film', id)) ?? false} onList={() => lib && toggleWatchlist(item, lib)} />
            </div>
            <div className="page">
                <Controls sources={sources} subtitles={subtitles} />
                <ResumeNote seconds={before} />
                <div className="mt-5 flex flex-wrap items-center gap-2"><WatchActions item={item} /></div>
                <div className="mt-5"><RatingInput item={item} /></div>
                <h1 className="mt-8 text-title">{film.title}</h1>
                <p className="edge mt-1">{film.genres.map(genreName).join(', ')}</p>
                <p className="mt-3 max-w-prose text-ink-soft">{film.overview || 'Bu film için henüz özet yok.'}</p>
                <div className="mt-12 flex flex-col gap-12">
                    <Cast cast={film.credits?.cast} />
                    {similar && similar.length > 0 && (
                        <Row title="Benzer filmler">{similar.slice(0, 12).map((s) => <RowItem key={s.id}><PosterCard item={toCard(s, 'film')} sizes="170px" /></RowItem>)}</Row>
                    )}
                </div>
            </div>
        </>
    )
}
