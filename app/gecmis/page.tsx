'use client'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { Compass, Play, Trash2, X } from 'lucide-react'
import { clearHistory, removeFromHistory } from '@/lib/actions'
import type { WatchProgress } from '@/lib/db'
import { formatDate, formatMinutes, historyGroup, type HistoryGroup } from '@/lib/dates'
import { mediaKey, type Library } from '@/lib/library'
import { useLibrary } from '@/hooks/useLibrary'
import { Poster } from '@/components/media/Poster'
import { WatchedMark } from '@/components/media/Marks'
import { Button, ButtonLink, IconButton } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { EmptyState, ErrorState, PageLoading } from '@/components/ui/Feedback'
import { PageHead } from '@/components/ui/PageHead'

const PAGE = 20
const GROUPS: HistoryGroup[] = ['Bugün', 'Dün', 'Bu hafta', 'Daha önce']
const TIME = new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' })

export default function HistoryPage() {
    const { data: lib, error, reload } = useLibrary()
    const [count, setCount] = useState(PAGE)
    const [clearing, setClearing] = useState(false)
    const groups = useMemo(() => {
        const g: Record<HistoryGroup, WatchProgress[]> = { Bugün: [], Dün: [], 'Bu hafta': [], 'Daha önce': [] }
        for (const p of lib?.progress.slice(0, count) ?? []) g[historyGroup(p.updatedAt)].push(p)
        return g
    }, [lib, count])
    if (error) return <div className="page py-10"><ErrorState error={error} onRetry={reload} /></div>
    if (!lib) return <PageLoading label="Geçmiş yükleniyor" />
    const total = lib.progress.length
    return (
        <div className="page">
            <PageHead
                title={total ? `Oynatıcıda ${total.toLocaleString('tr-TR')} yapım açtın.` : 'Oynatıcı geçmişi'}
                action={total > 0 && <Button variant="quiet" icon={Trash2} onClick={() => setClearing(true)}>Geçmişi temizle</Button>}
            >
                {total ? 'Kaldığın yapıma dön ya da kaydını sil. İzlendi işaretlerin bundan etkilenmez.' : null}
            </PageHead>
            {total === 0 ? (
                <EmptyState title="Henüz bir şey açmadın" action={<ButtonLink variant="primary" icon={Compass} href="/kesif">Keşfet</ButtonLink>}>
                    Oynatıcıda açtığın film ve bölümler burada sıralanır.
                </EmptyState>
            ) : (
                <div className="flex max-w-4xl flex-col gap-10">
                    {GROUPS.map((g) =>
                        groups[g].length ? (
                            <section key={g} aria-label={g}>
                                <h2 className="mb-3 text-title">{g}</h2>
                                <ul className="divide-y divide-line rounded-panel bg-sheet px-4 shadow-print sm:px-5">
                                    {groups[g].map((p) => <HistoryRow key={mediaKey(p.type, p.tmdbId)} item={p} lib={lib} dated={g === 'Daha önce' || g === 'Bu hafta'} />)}
                                </ul>
                            </section>
                        ) : null
                    )}
                    {total > count && <Button className="self-start" onClick={() => setCount(count + PAGE)}>Daha eskileri göster</Button>}
                </div>
            )}
            {clearing && (
                <Dialog
                    title="Oynatıcı geçmişi silinsin mi?"
                    description={`${total} kayıt silinir ve geri alınamaz. İzlendi işaretlerin, puanların ve listelerin durur.`}
                    onClose={() => setClearing(false)}
                    footer={
                        <>
                            <Button variant="quiet" onClick={() => setClearing(false)}>Vazgeç</Button>
                            <Button variant="primary" icon={Trash2} onClick={() => { void clearHistory(); setClearing(false) }}>Geçmişi temizle</Button>
                        </>
                    }
                />
            )}
        </div>
    )
}

function HistoryRow({ item: p, lib, dated }: { item: WatchProgress; lib: Library; dated: boolean }) {
    const film = p.type === 'film'
    const at = new Date(p.updatedAt)
    const play = film ? `/izle/film/${p.tmdbId}` : `/izle/dizi/${p.tmdbId}/${p.season ?? 1}/${p.episode ?? 1}`
    const spent = formatMinutes((p.timeSpentSeconds ?? 0) / 60)
    const seen = film
        ? lib.watchedAt.has(mediaKey('film', p.tmdbId))
        : lib.episodesBySeries.get(p.tmdbId)?.some((e) => e.seasonNumber === p.season && e.episodeNumber === p.episode)
    return (
        <li className="flex items-center gap-4 py-3.5">
            <Link href={`/${p.type}/${p.tmdbId}`} aria-label={p.title} className="relative w-14 shrink-0">
                <Poster path={p.posterPath} title={p.title} sizes="56px" />
                {seen && <WatchedMark className="absolute -bottom-1.5 -right-1.5 size-6" />}
            </Link>
            <div className="min-w-0 flex-1">
                <h3 className="line-clamp-1"><Link href={`/${p.type}/${p.tmdbId}`} className="hover:underline hover:underline-offset-4">{p.title}</Link></h3>
                <p className="line-clamp-1 text-[0.9375rem] text-ink-soft">{film ? 'Film' : `${p.season}. sezon ${p.episode}. bölüm${p.episodeTitle ? ` ${p.episodeTitle}` : ''}`}</p>
                <p className="edge mt-0.5">{[dated ? formatDate(p.updatedAt) : TIME.format(at), spent && `${spent} açık kaldı`].filter(Boolean).join(' · ')}</p>
            </div>
            <ButtonLink size="sm" icon={Play} href={play} aria-label={`${p.title}: ${seen ? 'yeniden aç' : 'devam et'}`}>
                <span className="max-sm:sr-only">{seen ? 'Yeniden aç' : 'Devam et'}</span>
            </ButtonLink>
            <IconButton label={`${p.title}: geçmişten sil`} icon={X} onClick={() => removeFromHistory(p.tmdbId, p.type, p.title, lib)} />
        </li>
    )
}
