'use client'
import { Suspense, useMemo, useState } from 'react'
import { Compass, Search, Trash2 } from 'lucide-react'
import type { MediaRef, MediaType } from '@/types'
import { deleteList } from '@/lib/actions'
import { formatDate, isKnownDate } from '@/lib/dates'
import type { CustomList, Library } from '@/lib/library'
import { fold } from '@/lib/utils'
import { mediaKey, waitingCount } from '@/lib/library'
import { useLibrary } from '@/hooks/useLibrary'
import { oneOf, useQuery } from '@/hooks/useQuery'
import { PosterCard, PosterGrid } from '@/components/media/PosterCard'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { EmptyState, ErrorState, PageLoading } from '@/components/ui/Feedback'
import { PageHead } from '@/components/ui/PageHead'
import { Segmented, Tabs } from '@/components/ui/Tabs'

const TABS = ['liste', 'izlenen', 'listelerim'] as const
const TYPES = ['hepsi', 'film', 'dizi'] as const
const SORTS = ['yeni', 'eski', 'ad', 'puan'] as const
const PAGE = 60

type Item = MediaRef & { at: string | null }

function Collection() {
    const { data: lib, error, reload } = useLibrary()
    const { params, update } = useQuery()
    const tab = oneOf(params.get('sekme'), TABS, 'liste')
    if (error) return <div className="page py-10"><ErrorState error={error} onRetry={reload} /></div>
    if (!lib) return <PageLoading label="Koleksiyon yükleniyor" />
    const [films, series] = (['film', 'dizi'] as MediaType[]).map((t) => lib.watched.filter((w) => w.type === t).length)
    return (
        <div className="page">
            <PageHead title={films + series ? `${[films && `${films.toLocaleString('tr-TR')} film`, series && `${series.toLocaleString('tr-TR')} dizi`].filter(Boolean).join(' ve ')} izledin.` : 'Koleksiyonum'}>
                {waitingCount(lib) ? `İzleme listende ${waitingCount(lib).toLocaleString('tr-TR')} yapım bekliyor.` : null}
            </PageHead>
            <Tabs
                label="Koleksiyon"
                value={tab}
                onChange={(v) => update({ sekme: v === 'liste' ? null : v })}
                items={[
                    { value: 'liste', label: 'İzleme listem', count: lib.watchlist.length },
                    { value: 'izlenen', label: 'İzlediklerim', count: lib.watched.length },
                    { value: 'listelerim', label: 'Özel listeler', count: lib.lists.length },
                ]}
            >
                {tab === 'listelerim' ? <Lists lib={lib} /> : <Shelf key={tab} tab={tab} lib={lib} />}
            </Tabs>
        </div>
    )
}

function Shelf({ tab, lib }: { tab: 'liste' | 'izlenen'; lib: Library }) {
    const { params, update } = useQuery()
    const [query, setQuery] = useState('')
    const [count, setCount] = useState(PAGE)
    const type = oneOf(params.get('tur'), TYPES, 'hepsi')
    const sort = oneOf(params.get('sirala'), SORTS, 'yeni')
    const tag = params.get('etiket') ?? ''

    const source = useMemo<Item[]>(
        () => (tab === 'liste' ? lib.watchlist.map((i) => ({ ...i, at: i.addedAt })) : lib.watched.map((i) => ({ ...i, at: isKnownDate(i.watchedAt) ? i.watchedAt : null }))),
        [tab, lib]
    )
    const tagged = useMemo(() => new Set(lib.tags.filter((t) => t.tag === tag).map((t) => `${t.type}:${t.tmdb_id}`)), [lib.tags, tag])
    const tags = useMemo(() => {
        const here = new Set(source.map((i) => mediaKey(i.type, i.id)))
        return [...new Set(lib.tags.filter((t) => here.has(`${t.type}:${t.tmdb_id}`)).map((t) => t.tag))].sort((a, b) => a.localeCompare(b, 'tr'))
    }, [lib.tags, source])
    const rows = useMemo(() => {
        const q = fold(query)
        const list = source.filter(
            (i) =>
                (type === 'hepsi' || i.type === type) &&
                (!tag || tagged.has(mediaKey(i.type, i.id))) &&
                (!q || fold(i.title).includes(q))
        )
        const rating = (i: Item) => lib.rating.get(mediaKey(i.type, i.id)) ?? 0
        return list.sort((a, b) =>
            sort === 'ad'
                ? a.title.localeCompare(b.title, 'tr')
                : sort === 'puan'
                  ? rating(b) - rating(a)
                  : // Tarihi bilinmeyenler iki sırada da sonda durur.
                    !a.at || !b.at
                    ? Number(!a.at) - Number(!b.at)
                    : a.at.localeCompare(b.at) * (sort === 'eski' ? 1 : -1)
        )
    }, [source, type, tag, tagged, query, sort, lib.rating])

    if (!source.length) {
        return tab === 'liste' ? (
            <EmptyState title="İzleme listen boş" className="mt-6" action={<ButtonLink variant="primary" icon={Compass} href="/kesif">Keşfet</ButtonLink>}>
                Bir afişin altındaki yer imine dokun; yapım burada bekler, çıkış günü takvimine düşer.
            </EmptyState>
        ) : (
            <EmptyState title="Henüz izlenen kaydın yok" className="mt-6" action={<ButtonLink variant="primary" icon={Compass} href="/kesif">Keşfet</ButtonLink>}>
                Bir afişin altındaki tike dokun; izlediklerin tarihiyle burada birikir.
            </EmptyState>
        )
    }
    return (
        <>
            <div className="flex flex-wrap items-center gap-2 py-5">
                <label className="relative w-full sm:w-60">
                    <span className="sr-only">Koleksiyonda ara</span>
                    <Search size={16} aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-mute" />
                    <input type="search" className="field pl-9" placeholder="Koleksiyonda ara" value={query} onChange={(e) => setQuery(e.target.value)} />
                </label>
                <Segmented label="Tür" value={type} onChange={(v) => update({ tur: v === 'hepsi' ? null : v })} items={[{ value: 'hepsi', label: 'Hepsi' }, { value: 'film', label: 'Film' }, { value: 'dizi', label: 'Dizi' }]} />
                {(tags.length > 0 || tag) && (
                    <select aria-label="Etiket" className="field w-auto max-w-[12rem]" value={tag} onChange={(e) => update({ etiket: e.target.value || null })}>
                        <option value="">Bütün etiketler</option>
                        {(tag && !tags.includes(tag) ? [tag, ...tags] : tags).map((t) => <option key={t}>{t}</option>)}
                    </select>
                )}
                <select aria-label="Sıralama" className="field w-auto sm:ml-auto" value={sort} onChange={(e) => update({ sirala: e.target.value === 'yeni' ? null : e.target.value })}>
                    <option value="yeni">Önce yeni</option>
                    <option value="eski">Önce eski</option>
                    <option value="ad">Ada göre</option>
                    <option value="puan">Puanıma göre</option>
                </select>
            </div>
            {rows.length ? (
                <>
                    <h2 className="sr-only">Yapımlar</h2>
                    <PosterGrid>
                        {rows.slice(0, count).map((i) => (
                            <li key={mediaKey(i.type, i.id)}><PosterCard item={i} note={(i.at && formatDate(i.at)) || undefined} /></li>
                        ))}
                    </PosterGrid>
                    {rows.length > count && <Button className="mt-8" onClick={() => setCount(count + PAGE)}>{(rows.length - count).toLocaleString('tr-TR')} yapım daha göster</Button>}
                </>
            ) : (
                <EmptyState title="Bu süzgece uyan yapım yok" action={<Button onClick={() => { setQuery(''); update({ tur: null, etiket: null }) }}>Süzgeci temizle</Button>} />
            )}
        </>
    )
}

function Lists({ lib }: { lib: Library }) {
    const [deleting, setDeleting] = useState<CustomList | null>(null)
    if (!lib.lists.length) {
        return (
            <EmptyState title="Özel listen yok" className="mt-6" action={<ButtonLink href="/kesif" icon={Compass} variant="primary">Keşfet</ButtonLink>}>
                Bir film ya da dizi sayfasındaki “Liste ve etiket” düğmesiyle kendi listeni kur: “Kış filmleri”, “Annemle izlenecekler”.
            </EmptyState>
        )
    }
    return (
        <div className="flex flex-col gap-12 pt-6">
            {lib.lists.map((l) => (
                <section key={l.id} aria-label={l.name}>
                    <div className="mb-4 flex items-center justify-between gap-4 border-b border-line pb-2">
                        <h2 className="min-w-0 truncate text-title">{l.name} <span className="font-medium text-ink-mute">{l.items.length}</span></h2>
                        <Button size="sm" variant="quiet" icon={Trash2} onClick={() => setDeleting(l)}>Listeyi sil</Button>
                    </div>
                    {l.items.length ? (
                        <PosterGrid>{l.items.map((i) => <li key={mediaKey(i.type, i.id)}><PosterCard item={i} showType /></li>)}</PosterGrid>
                    ) : (
                        <p className="text-ink-soft">Bu liste boş. Yapım sayfalarından ekleyebilirsin.</p>
                    )}
                </section>
            ))}
            {deleting && (
                <Dialog
                    title={`${deleting.name} silinsin mi?`}
                    description="Yalnız liste silinir. İçindeki yapımların izlendi işareti ve puanı durur. Bu işlem geri alınamaz."
                    onClose={() => setDeleting(null)}
                    footer={
                        <>
                            <Button variant="quiet" onClick={() => setDeleting(null)}>Vazgeç</Button>
                            <Button variant="primary" icon={Trash2} onClick={() => { void deleteList(deleting.id, deleting.name); setDeleting(null) }}>Listeyi sil</Button>
                        </>
                    }
                />
            )}
        </div>
    )
}

export default function Page() {
    return <Suspense fallback={<PageLoading />}><Collection /></Suspense>
}
