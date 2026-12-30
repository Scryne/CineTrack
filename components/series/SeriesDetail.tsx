'use client'
import Link from 'next/link'
import type { MediaRef } from '@/types'
import { formatDate, formatMinutes, parseDay, relativeDay, yearOf } from '@/lib/dates'
import { genreName } from '@/lib/genres'
import { getSeriesDetail, getSeriesExternalIds } from '@/lib/tmdb'
import { seriesProgress } from '@/lib/progress'
import { useAsync } from '@/hooks/useAsync'
import { useLibrary } from '@/hooks/useLibrary'
import { episodeMinutes } from '@/hooks/useStats'
import { Cast, DetailFallback, DetailHead, Facts, findTrailer, MetaLine, Providers, Scores, Trailer } from '@/components/media/Detail'
import { MediaActions } from '@/components/media/MediaActions'
import { Poster } from '@/components/media/Poster'
import { UpNextItem } from '@/components/home/UpNext'
import { SeasonStrip } from './SeasonStrip'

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
    // Özel bölümler (sezon 0) sonda durur; ilerlemeye sayılmaz.
    const seasons = [...(series.seasons ?? [])].filter((s) => s.episode_count > 0).sort((a, b) => (a.season_number || 999) - (b.season_number || 999))

    return (
        <div className="page flex flex-col gap-14 py-8 sm:py-12">
            <DetailHead item={item} original={series.original_name}>
                <MetaLine parts={['Dizi', yearOf(series.first_air_date), seriesStatus(series.status), series.genres.map(genreName).join(', ')]} />
                <Scores average={series.vote_average} votes={series.vote_count} imdbId={ids?.imdb_id} />
                {next && nextDate && (
                    <p className="mt-4 font-semibold">
                        S{next.season_number} B{next.episode_number} {relativeDay(nextDate)} çıkıyor
                        <span className="font-normal text-ink-mute"> · {formatDate(next.air_date)}</span>
                    </p>
                )}
                <MediaActions
                    item={item}
                    play={resume?.season && resume.episode
                        ? { href: `/izle/dizi/${id}/${resume.season}/${resume.episode}`, label: `S${resume.season} B${resume.episode} devam et` }
                        : { href: `/izle/dizi/${id}/${seasons[0]?.season_number || 1}/1`, label: 'İzle' }}
                />
                <p className="mt-6 max-w-prose text-[1.0625rem] leading-relaxed text-ink-soft">{series.overview || 'Bu dizi için henüz özet yok.'}</p>
            </DetailHead>

            <section aria-labelledby="durum" className="grid gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
                <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                        <h2 id="durum" className="text-title">Sezonlar</h2>
                        <p className="tabular-nums text-ink-soft">
                            {progress.finished
                                ? 'Diziyi tamamladın'
                                : progress.caughtUp
                                  ? 'Yayınlanan her bölümü izledin'
                                  : progress.watched > 0
                                    ? `${progress.watched} / ${progress.aired} bölüm izledin`
                                    : `${progress.aired} bölüm yayınlandı`}
                        </p>
                    </div>
                    <ul className="mt-4 border-b border-line">
                        {seasons.map((s) => {
                            const p = progress.seasons.find((x) => x.seasonNumber === s.season_number)
                            return (
                                <li key={s.id} className="border-t border-line">
                                    <Link href={`/dizi/${id}/sezon/${s.season_number}`} className="group flex items-center gap-4 py-3 -outline-offset-2">
                                        <Poster path={s.poster_path ?? series.poster_path} title={s.name} sizes="56px" className="w-14 shrink-0" />
                                        <span className="min-w-0 flex-1">
                                            <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                                                <span className="font-semibold group-hover:underline group-hover:underline-offset-4">{s.name}</span>
                                                <span className="edge">
                                                    {[p && p.watched > 0 ? `${p.watched} / ${p.total}` : `${s.episode_count} bölüm`, yearOf(s.air_date)].filter(Boolean).join(' · ')}
                                                </span>
                                            </span>
                                            {p && <SeasonStrip season={p} className="mt-2.5" />}
                                        </span>
                                    </Link>
                                </li>
                            )
                        })}
                    </ul>
                </div>
                <div className="flex flex-col gap-10">
                    {lib && progress.watched > 0 && progress.remaining > 0 && (
                        <div>
                            <h2 className="mb-3 text-title">Sırada</h2>
                            <ul className="border-b border-line"><UpNextItem item={{ id, detail: series, progress }} lib={lib} /></ul>
                        </div>
                    )}
                    <Facts
                        rows={[
                            ['İlk yayın', formatDate(series.first_air_date)],
                            ['Sezon', String(progress.seasons.length)],
                            ['Bölüm', String(progress.total)],
                            ['Bölüm süresi', minutes],
                            ['Kanal', series.networks?.map((n) => n.name).join(', ')],
                        ]}
                    />
                    <Providers id={id} type="dizi" />
                </div>
            </section>
            <Cast cast={series.credits?.cast} />
            <div className="max-w-3xl"><Trailer video={findTrailer(series.videos?.results)} image={series.backdrop_path} title={series.name} /></div>
        </div>
    )
}
