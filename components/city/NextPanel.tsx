'use client'
import Link from 'next/link'
import { Check, Play } from 'lucide-react'
import { formatDate, formatMinutes, parseDay, relativeDay } from '@/lib/dates'
import type { Library } from '@/lib/library'
import { episodeName } from '@/lib/progress'
import { useNextEpisode } from '@/hooks/useNextEpisode'
import type { TrackedSeries } from '@/hooks/useTracked'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Poster, Still } from '@/components/media/Poster'

/**
 * Seçili dizinin sıradaki bölümü ve iki eylemi. Görsel dizinindir, bölümün değil: izlenmemiş bölümün sahnesi sürprizi
 * bozar.
 */
export function NextPanel({ item, lib }: { item: TrackedSeries; lib: Library }) {
    const { detail, progress: p, id } = item
    const { episode, loading, error, reload, busy, mark } = useNextEpisode(item, lib)
    const coming = detail.next_episode_to_air
    const day = parseDay(coming?.air_date)
    const minutes = formatMinutes(episode?.runtime ? episode.runtime * p.remaining : null)
    return (
        <section aria-label="Seçili dizi" aria-busy={loading || busy} className="panel">
            <Link href={`/dizi/${id}`} tabIndex={-1} aria-hidden className="panel-gorsel">
                <Still path={detail.backdrop_path ?? detail.poster_path} title="" sizes="400px" className="rounded-none max-lg:hidden" />
                <Poster path={detail.poster_path} title="" sizes="110px" className="aspect-auto rounded-none shadow-none lg:hidden" />
            </Link>
            <div className="panel-metin">
                <h2 className="line-clamp-2 text-title"><Link href={`/dizi/${id}`} className="hover:underline hover:underline-offset-4">{detail.name}</Link></h2>
                {error ? (
                    <p className="mt-1 text-sm text-warn">
                        Bölüm bilgisi gelmedi. <button type="button" onClick={reload} className="min-h-11 font-semibold underline underline-offset-4">Yeniden dene</button>
                    </p>
                ) : episode ? (
                    <p className="mt-0.5 line-clamp-2">
                        <b className="font-bold tabular-nums text-mark">{episode.season_number}. sezon {episode.episode_number}. bölüm</b>{' '}
                        <span className="text-ink-soft">{episodeName(episode.name)}</span>
                    </p>
                ) : loading ? (
                    <span className="skeleton mt-2 block h-5 w-44" />
                ) : (
                    <p className="mt-0.5 text-ink-soft">
                        {p.aired === 0 ? 'Henüz yayınlanmadı.' : 'Yayınlanan her bölümü izledin.'}
                        {coming && day && ` ${coming.season_number}. sezon ${coming.episode_number}. bölüm ${relativeDay(day)}, ${formatDate(coming.air_date)}.`}
                    </p>
                )}
                {(episode || loading) && (
                    <p className="edge mt-1">{p.remaining.toLocaleString('tr-TR')} bölüm kaldı{minutes && `, yaklaşık ${minutes}`}</p>
                )}
                <div className="panel-eylem">
                    {episode || loading ? (
                        <>
                            <Button variant="primary" icon={Check} busy={busy} disabled={!episode || loading} onClick={mark}>İzledim</Button>
                            {episode && <ButtonLink icon={Play} href={`/izle/dizi/${id}/${episode.season_number}/${episode.episode_number}`}>İzle</ButtonLink>}
                        </>
                    ) : (
                        <ButtonLink href={`/dizi/${id}`}>Dizinin sayfası</ButtonLink>
                    )}
                </div>
            </div>
        </section>
    )
}
