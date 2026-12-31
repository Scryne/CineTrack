'use client'
import Link from 'next/link'
import { useLayoutEffect, useMemo, useRef } from 'react'
import type { MediaRef } from '@/types'
import { addDays, dayKey, daysFromToday, formatFull, relativeDay } from '@/lib/dates'
import { diary, episodesLabel, findRef, type Library } from '@/lib/library'
import { releaseLabel, type Release } from '@/lib/schedule'
import type { TrackedSeries } from '@/hooks/useTracked'
import { Poster } from '@/components/media/Poster'
import { mediaHref } from '@/components/media/PosterCard'
import { WatchedMark } from '@/components/media/Marks'
import { cn } from '@/lib/utils'

const SPAN = 30
const PER_DAY = 3

type Entry = MediaRef & { label: string; watched: boolean }

/**
 * Günlük: bir ay geri, bir ay ileri. Solda izlenenler, sağda çıkacaklar, ortada bugün.
 * Boş gün ince bir çentiğe iner; şerit böylece boşluk değil, izlemenin yoğunluğunu gösterir.
 */
export function TimeStrip({ lib, series, releases, loading }: { lib: Library; series: TrackedSeries[]; releases: Release[]; loading: boolean }) {
    const scroller = useRef<HTMLOListElement>(null)
    const today = useRef<HTMLLIElement>(null)

    const days = useMemo(() => {
        const now = new Date()
        const byDay = new Map<string, Entry[]>()
        const add = (day: string, entry: Entry) => byDay.set(day, [...(byDay.get(day) ?? []), entry])
        const names = new Map(series.map((s) => [s.id, s.detail]))
        const from = dayKey(addDays(now, -SPAN))
        for (const d of diary(lib)) {
            if (d.day < from) break
            const detail = d.type === 'dizi' ? names.get(d.id) : undefined
            const ref: MediaRef | null = detail
                ? { id: d.id, type: 'dizi', title: detail.name, posterPath: detail.poster_path }
                : findRef(lib, d.type, d.id)
            if (ref) add(d.day, { ...ref, label: d.type === 'film' ? 'Film' : episodesLabel(d.episodes), watched: true })
        }
        const start = dayKey(now)
        const end = dayKey(addDays(now, SPAN))
        for (const r of releases) {
            if (r.day < start || r.day > end) continue
            const seen =
                r.type === 'film'
                    ? lib.watchedAt.has(`film:${r.id}`)
                    : lib.episodesBySeries.get(r.id)?.some((e) => e.seasonNumber === r.seasonNumber && e.episodeNumber === r.episodeNumber)
            if (!seen) add(r.day, { id: r.id, type: r.type, title: r.title, posterPath: r.posterPath, label: releaseLabel(r), watched: false })
        }
        return Array.from({ length: SPAN * 2 + 1 }, (_, i) => {
            const date = addDays(now, i - SPAN)
            return { date, key: dayKey(date), entries: byDay.get(dayKey(date)) ?? [] }
        })
    }, [lib, series, releases])

    // Şerit bugünü ortalayarak açılır; kullanıcı kaydırdıktan sonra yerinde kalır.
    const touched = useRef(false)
    useLayoutEffect(() => {
        const [box, mark] = [scroller.current, today.current]
        if (box && mark && !touched.current) box.scrollLeft = mark.offsetLeft - box.clientWidth / 2 + mark.offsetWidth / 2
    }, [days])

    return (
        <section aria-label="Zaman şeridi: son otuz gün ve gelecek otuz gün" >
            <h2 className="text-title">Son ay ve gelecek ay</h2>
            <p className="mb-3 mt-1 text-sm text-ink-mute">Solda izlediklerin, sağda çıkacaklar</p>
            <ol
                ref={scroller}
                tabIndex={0}
                aria-label="Günler"
                onPointerDown={() => (touched.current = true)}
                onWheel={() => (touched.current = true)}
                onKeyDown={() => (touched.current = true)}
                className="scroller items-stretch rounded-panel bg-sheet px-4 shadow-print -outline-offset-2 sm:px-6"
            >
                {days.map(({ date, key, entries }) => {
                    const offset = daysFromToday(date)
                    const isToday = offset === 0
                    const month = date.getDate() === 1 || offset === -SPAN
                    if (!entries.length && !isToday) {
                        return (
                            <li key={key} aria-hidden className="flex w-4 shrink-0 flex-col items-center justify-end pb-3">
                                <span className={cn('w-px bg-line', month ? 'h-8' : 'h-3')} />
                                <span className="edge mt-1.5 h-4 whitespace-nowrap text-xs">
                                    {month ? <MonthName date={date} /> : ''}
                                </span>
                            </li>
                        )
                    }
                    const shown = entries.slice(0, PER_DAY)
                    return (
                        <li key={key} ref={isToday ? today : undefined} className={cn('relative flex shrink-0 flex-col justify-end px-2 pb-3 pt-5', isToday && 'ml-2.5 min-w-28 pl-3')}>
                            {isToday && <span aria-hidden className="absolute inset-y-0 left-0 w-0.5 bg-mark" />}
                            {shown.length > 0 ? (
                                <ul className="flex gap-2">
                                    {shown.map((e) => (
                                        <li key={`${e.type}${e.id}${e.label}`} className="w-[4.75rem] sm:w-[5.5rem]">
                                            <Link href={mediaHref(e)} title={e.title} className="group block rounded-frame">
                                                <span className="relative block transition-transform duration-200 ease-out group-hover:-translate-y-1">
                                                    <Poster path={e.posterPath} title={e.title} sizes="90px" />
                                                    {e.watched && <WatchedMark className="absolute -bottom-1.5 -right-1.5 size-6" />}
                                                </span>
                                                <span className="edge mt-2 block truncate text-xs">
                                                    <span className="sr-only">{e.title}, </span>
                                                    {e.label}
                                                </span>
                                            </Link>
                                        </li>
                                    ))}
                                    {entries.length > PER_DAY && (
                                        <li className="self-center">
                                            <Link href={offset >= 0 ? '/takvim' : '/koleksiyon?sekme=izlenen'} className="edge flex min-h-11 items-center px-1">
                                                +{entries.length - PER_DAY}
                                                <span className="sr-only"> yapım daha</span>
                                            </Link>
                                        </li>
                                    )}
                                </ul>
                            ) : (
                                <span className="edge">{loading ? 'Yayınlara bakılıyor' : 'Kayıt yok'}</span>
                            )}
                            <span className={cn('mt-2 flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold tabular-nums', isToday ? 'text-mark' : 'text-ink-soft')}>
                                <time className="inline-block first-letter:uppercase" dateTime={key} title={formatFull(date)}>
                                    {isToday ? 'Bugün' : Math.abs(offset) < 7 ? relativeDay(date) : <DayName date={date} />}
                                </time>
                            </span>
                        </li>
                    )
                })}
            </ol>
        </section>
    )
}

const MONTH = new Intl.DateTimeFormat('tr-TR', { month: 'short' })
const DAY = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short' })
const MonthName = ({ date }: { date: Date }) => MONTH.format(date)
const DayName = ({ date }: { date: Date }) => DAY.format(date)
