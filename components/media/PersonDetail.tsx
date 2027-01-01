'use client'
import { useMemo, useState } from 'react'
import { ageAt, formatDate, parseDay, yearOf } from '@/lib/dates'
import { getPersonDetail, type TMDBPersonCredit } from '@/lib/tmdb'
import type { CardItem } from '@/lib/cards'
import { useAsync } from '@/hooks/useAsync'
import { mediaKey, type Library } from '@/lib/library'
import { useLibrary } from '@/hooks/useLibrary'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/Button'
import { Tabs } from '@/components/ui/Tabs'
import { DetailFallback, Facts } from './Detail'
import { Poster } from './Poster'
import { PosterCard, PosterGrid } from './PosterCard'

const DEPARTMENT: Record<string, string> = { Acting: 'Oyuncu', Directing: 'Yönetmen', Writing: 'Senarist', Production: 'Yapımcı', Sound: 'Ses', Camera: 'Görüntü', Editing: 'Kurgu', Art: 'Sanat', Crew: 'Ekip', 'Visual Effects': 'Görsel efekt', 'Costume & Make-Up': 'Kostüm ve makyaj', Lighting: 'Işık', Creator: 'Yaratıcı' }
const PAGE = 24

/** Aynı yapımdaki birden çok rol tek kart olur; en bilinen yapım üstte. */
function credits(cast: TMDBPersonCredit[], media: 'movie' | 'tv') {
    const byId = new Map<number, CardItem & { roles: string[]; votes: number }>()
    for (const c of cast) {
        if (c.media_type !== media) continue
        const role = c.character?.replace(/^Self\b/, 'Kendisi').replace('(archive footage)', '(arşiv)').replace('(voice)', '(ses)').replace('(uncredited)', '').trim()
        const old = byId.get(c.id)
        if (old) {
            if (role && !old.roles.includes(role)) old.roles.push(role)
            continue
        }
        const date = c.release_date || c.first_air_date || ''
        byId.set(c.id, { id: String(c.id), type: media === 'movie' ? 'film' : 'dizi', title: c.title ?? c.name ?? '', posterPath: c.poster_path, year: yearOf(date), roles: role ? [role] : [], votes: c.vote_count ?? 0 })
    }
    return [...byId.values()].sort((a, b) => b.votes - a.votes)
}

const isTracked = (lib: Library, c: CardItem) => {
    const key = mediaKey(c.type, c.id)
    return lib.watchedAt.has(key) || lib.inList.has(key) || (c.type === 'dizi' && lib.episodesBySeries.has(c.id))
}

export function PersonDetail({ id }: { id: string }) {
    const { data: person, error, reload } = useAsync(`kisi:${id}`, () => getPersonDetail(id))
    const [tab, setTab] = useState<'film' | 'dizi' | null>(null)
    const [open, setOpen] = useState(false)
    const [count, setCount] = useState(PAGE)
    const lists = useMemo(() => {
        const cast = person?.combined_credits?.cast ?? []
        return { film: credits(cast, 'movie'), dizi: credits(cast, 'tv') }
    }, [person])
    const { data: lib } = useLibrary()
    const mine = lib ? [...lists.film, ...lists.dizi].filter((c) => isTracked(lib, c)).length : 0
    if (!person) return <DetailFallback error={error} onRetry={reload} />

    const active = tab ?? (lists.film.length || !lists.dizi.length ? 'film' : 'dizi')
    const items = lists[active]
    const death = parseDay(person.deathday)
    const age = ageAt(person.birthday, death ?? new Date())
    const long = person.biography.length > 420
    return (
        <>
        <div className="kunye">
            <div className="page">
            <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-x-5 gap-y-6 sm:grid-rows-[auto_1fr] sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-x-8 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-x-12">
                <Poster path={person.profile_path} title={person.name} sizes="(min-width: 640px) 256px, 120px" priority className="kemer self-start shadow-window sm:row-span-2" />
                <div className="min-w-0 self-end sm:self-start">
                    <h1 className="display [overflow-wrap:anywhere]">{person.name}</h1>
                    <p className="mt-2">
                        {[DEPARTMENT[person.known_for_department] ?? 'Sinema çalışanı', age !== null && (death ? `${age} yaşında öldü` : `${age} yaşında`)].filter(Boolean).join(' · ')}
                    </p>
                    {mine > 0 && <p className="mt-2 font-bold text-[color:var(--sky-mark)]">Arşivinde {mine} yapımı var</p>}
                </div>
                <div className="col-span-2 sm:col-span-1 sm:-mt-2">
                    <div className="max-w-md">
                        <Facts rows={[['Doğum', formatDate(person.birthday)], ['Ölüm', formatDate(person.deathday)], ['Doğum yeri', person.place_of_birth]]} />
                    </div>
                    <p className={cn('mt-5 max-w-prose whitespace-pre-line', long && !open && 'line-clamp-5')}>{person.biography || 'Bu kişi için biyografi yazılmamış.'}</p>
                    {long && (
                        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="min-h-11 font-semibold underline underline-offset-4">
                            {open ? 'Biyografiyi kısalt' : 'Biyografinin tamamı'}
                        </button>
                    )}
                </div>
            </div>
            </div>
        </div>
            <div className="page mt-8">
                <Tabs
                    label="Yapımlar"
                    items={[{ value: 'film', label: 'Filmler', count: lists.film.length }, { value: 'dizi', label: 'Diziler', count: lists.dizi.length }]}
                    value={active}
                    onChange={(v) => { setTab(v); setCount(PAGE) }}
                >
                    <div className="pt-6">
                        <h2 className="sr-only">{active === 'film' ? 'Filmler' : 'Diziler'}</h2>
                        {items.length ? (
                            <PosterGrid>
                                {items.slice(0, count).map((c) => (
                                    <li key={c.id}>
                                        <PosterCard play item={c} note={[c.year ?? 'Tarihi yok', c.roles.join(', ')].filter(Boolean).join(' · ')} />
                                    </li>
                                ))}
                            </PosterGrid>
                        ) : (
                            <p className="py-6 text-ink-soft">Kayıtlı {active === 'film' ? 'film' : 'dizi'} yok.</p>
                        )}
                        {items.length > count && <Button className="mt-8" onClick={() => setCount(count + PAGE)}>{items.length - count} yapım daha göster</Button>}
                    </div>
                </Tabs>
            </div>
        </>
    )
}
