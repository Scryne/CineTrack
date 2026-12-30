'use client'
import { useState } from 'react'
import { discover } from '@/lib/tmdb'
import { GENRES } from '@/lib/genres'
import { useAsync } from '@/hooks/useAsync'
import { cn } from '@/lib/utils'
import { ErrorState, PosterSkeletons } from '@/components/ui/Feedback'
import { PosterCard, toCard } from '@/components/media/PosterCard'
import { Row, RowItem } from '@/components/ui/Row'

const KEYS = ['aksiyon', 'komedi', 'dram', 'bilim-kurgu', 'gerilim', 'korku', 'romantik', 'animasyon']
const CHOICES = KEYS.map((k) => GENRES.find((g) => g.key === k)!)

export function GenreExplorer() {
    const [genre, setGenre] = useState<string | null>(null)
    const selected = CHOICES.find((g) => g.key === genre)
    const { data, previous, error, loading, reload } = useAsync(`tur:${genre}`, () =>
        discover({ genreIds: selected ? [selected.film!] : undefined }, 'film')
    )
    const films = (data ?? previous)?.results ?? []
    return (
        <div>
            <Row title={selected ? `${selected.name} filmleri` : 'Popüler filmler'} href={genre ? `/kesif?type=film&tur=${genre}` : '/kesif?type=film'}>
                {error ? (
                    <li className="w-full"><ErrorState error={error} onRetry={reload} /></li>
                ) : films.length ? (
                    films.map((f) => (
                        <RowItem key={f.id} className={cn('w-[8.5rem] transition-opacity sm:w-[10rem]', loading && 'opacity-50')}>
                            <PosterCard item={toCard(f, 'film')} sizes="170px" />
                        </RowItem>
                    ))
                ) : (
                    <li className="flex gap-4"><PosterSkeletons count={7} className="w-[8.5rem] sm:w-[10rem]" /></li>
                )}
            </Row>
            <div role="group" aria-label="Tür seç" className="mt-3 flex flex-wrap gap-2">
                {CHOICES.map((g) => (
                    <button
                        key={g.key}
                        type="button"
                        aria-pressed={g.key === genre}
                        onClick={() => setGenre(g.key === genre ? null : g.key)}
                        className={cn('min-h-10 rounded-control border px-3.5 text-sm font-semibold transition-colors', g.key === genre ? 'border-ink bg-ink text-sheet' : 'border-line text-ink-soft hover:border-ink-mute hover:text-ink')}
                    >
                        {g.name}
                    </button>
                ))}
            </div>
        </div>
    )
}
