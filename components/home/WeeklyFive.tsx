'use client'
import Link from 'next/link'
import { useState } from 'react'
import { Info, Play } from 'lucide-react'
import type { TMDBMovieResult } from '@/lib/tmdb'
import { cn } from '@/lib/utils'
import { ButtonLink } from '@/components/ui/Button'
import { Poster, Still } from '@/components/media/Poster'
import { QuickActions, toCard } from '@/components/media/PosterCard'
import { formatScore } from '@/components/media/Marks'

/** Haftanın beş filmi: büyük kare ve seçilebilir beş baskı. Kendi kendine dönmez. */
export function WeeklyFive({ films }: { films: TMDBMovieResult[] }) {
    const [index, setIndex] = useState(0)
    const film = films[index]
    if (!film) return null
    const item = toCard(film, 'film')
    return (
        <section aria-label="Haftanın beş filmi">
            <h2 className="mb-4 text-title">Haftanın beş filmi</h2>
            <div className="grid gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-8">
                <Link href={`/film/${film.id}`} aria-label={film.title} className="block rounded-frame">
                    <Still path={film.backdrop_path} title={film.title} sizes="(min-width: 1024px) 700px, 100vw" className="shadow-print" />
                </Link>
                <div className="flex flex-col">
                    <div className="lg:min-h-[13.5rem]">
                        <h3 className="text-2xl leading-tight tracking-tight [overflow-wrap:anywhere]">{film.title}</h3>
                        <p className="edge mt-1">{[item.year, item.score && `TMDB ${formatScore(item.score)}`].filter(Boolean).join(' · ')}</p>
                        <p className="mt-2 line-clamp-3 text-ink-soft">{film.overview || 'Bu film için henüz Türkçe özet yok.'}</p>
                        <div className="mt-4 flex flex-wrap items-center gap-2">
                            <ButtonLink size="sm" icon={Info} href={`/film/${film.id}`}>Ayrıntılar</ButtonLink>
                            <ButtonLink size="sm" variant="quiet" icon={Play} href={`/izle/film/${film.id}`}>İzle</ButtonLink>
                            <QuickActions item={item} className="" />
                        </div>
                    </div>
                    <div role="group" aria-label="Film seç" className="mt-5 grid grid-cols-5 gap-2.5 sm:max-w-md">
                        {films.map((f, i) => (
                            <button
                                key={f.id}
                                type="button"
                                aria-pressed={i === index}
                                aria-label={f.title}
                                onClick={() => setIndex(i)}
                                className={cn('rounded-frame pb-1.5 transition-opacity', i === index ? 'border-b-[3px] border-mark' : 'border-b-[3px] border-transparent opacity-70 hover:opacity-100')}
                            >
                                <Poster path={f.poster_path} title={f.title} sizes="90px" />
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    )
}
