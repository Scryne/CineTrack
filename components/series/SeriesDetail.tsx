'use client'
import type { MediaRef } from '@/types'
import { formatDate, formatMinutes, parseDay, relativeDay, yearOf } from '@/lib/dates'
import { genreName } from '@/lib/genres'
import { getSeriesDetail, getSeriesExternalIds } from '@/lib/tmdb'
import { seriesProgress } from '@/lib/progress'
import { useAsync } from '@/hooks/useAsync'
import { useLibrary } from '@/hooks/useLibrary'
import { episodeMinutes } from '@/hooks/useStats'
import { Cast, DetailFallback, DetailHead, FactsCard, findTrailer, MetaLine, Providers, Scores, Trailer } from '@/components/media/Detail'
import { MediaActions } from '@/components/media/MediaActions'
import { Tower } from './Tower'

const STATUS: Record<string, string> = {
    'Returning Series': 'Devam ediyor',
    'In Production': 'Yapımda',
    Planned: 'Planlandı',
    Pilot: 'Pilot',
    Ended: 'Final yaptı',
    Canceled: 'İptal edildi',
}
export const seriesStatus = (status: string) => STATUS[status] ?? 'Durumu bilinmiyor'

export function SeriesDetail({ id }: { id: string }) {
    const { data: series, error, reload } = useAsync(`dizi:${id}`, () => getSeriesDetail(id))
    const { data: ids } = useAsync(`dizi-kimlik:${id}`, () => getSeriesExternalIds(id).catch(() => null))
    const { data: lib } = useLibrary()
    if (!series) return <DetailFallback error={error} onRetry={reload} />

    const item: MediaRef = { id, type: 'dizi', title: series.name, posterPath: series.poster_path }
    const progress = seriesProgress(series, lib?.episodesBySeries.get(id) ?? [])
    const resume = lib?.progress.find((p) => p.type === 'dizi' && p.tmdbId === id)
    const next = series.next_episode_to_air
    const nextDate = parseDay(next?.air_date)
    const minutes = formatMinutes(episodeMinutes(series))
    const first = progress.seasons[0]?.seasonNumber ?? 1

    return (
        <>
            <DetailHead item={item} original={series.original_name}>
                <MetaLine parts={['Dizi', yearOf(series.first_air_date), seriesStatus(series.status), series.genres.map(genreName).join(', ')]} />
                <Scores average={series.vote_average} votes={series.vote_count} imdbId={ids?.imdb_id} />
                {next && nextDate && (
                    <p className="mt-4 font-semibold">
                        {next.season_number}. sezon {next.episode_number}. bölüm {relativeDay(nextDate)} çıkıyor
                        <span className="font-normal"> · {formatDate(next.air_date)}</span>
                    </p>
                )}
                <MediaActions
                    item={item}
                    play={resume?.season && resume.episode
                        ? { href: `/izle/dizi/${id}/${resume.season}/${resume.episode}`, label: `${resume.season}. sezon ${resume.episode}. bölüme devam et` }
                        : { href: `/izle/dizi/${id}/${first}/1`, label: 'İzle' }}
                />
                <p className="mt-5 max-w-prose leading-relaxed">{series.overview || 'Bu dizi için henüz özet yok.'}</p>
            </DetailHead>

            <div className="page mt-10 flex flex-col gap-14 sm:mt-14">
                <Tower series={series} progress={progress} lib={lib ?? null} />
                <div className="vitrinler">
                    <FactsCard
                        rows={[
                            ['İlk yayın', formatDate(series.first_air_date)],
                            ['Sezon', String(progress.seasons.length)],
                            ['Bölüm', progress.total.toLocaleString('tr-TR')],
                            ['Bölüm süresi', minutes],
                            ['Kanal', series.networks?.map((n) => n.name).join(', ')],
                        ]}
                    />
                    <Providers id={id} type="dizi" />
                    <Trailer video={findTrailer(series.videos?.results)} image={series.backdrop_path} title={series.name} />
                </div>
                <Cast cast={series.credits?.cast} />
            </div>
        </>
    )
}
