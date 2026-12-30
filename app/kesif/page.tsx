'use client'
import { Suspense, useMemo, useState } from 'react'
import { LayoutGrid, List, SlidersHorizontal } from 'lucide-react'
import type { MediaType } from '@/types'
import { oneOf, useQuery } from '@/hooks/useQuery'
import { activeCount, DEFAULTS, readState, writeState, type ExploreState } from '@/components/kesif/filters'
import { FilterPanel } from '@/components/kesif/FilterPanel'
import { Results } from '@/components/kesif/Results'
import { Button, IconButton } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { PageLoading } from '@/components/ui/Feedback'
import { PageHead } from '@/components/ui/PageHead'
import { Segmented } from '@/components/ui/Tabs'

function Explore() {
    const { params, update } = useQuery()
    const [open, setOpen] = useState(false)
    const text = params.toString()
    const state = useMemo(() => readState(new URLSearchParams(text)), [text])
    const view = oneOf(params.get('gorunum'), ['izgara', 'liste'] as const, 'izgara')
    const key = JSON.stringify(state)
    const change = (patch: Partial<ExploreState>) => {
        // Tür değişince diğer türde olmayan süzgeçler (korku dizisi, dizi süresi) kendiliğinden düşer.
        const next = { ...state, ...patch }
        update(writeState(readState(new URLSearchParams(Object.entries(writeState(next)).flatMap(([k, v]) => (v ? [[k, v]] : []))))))
    }
    const reset = () => change({ ...DEFAULTS, type: state.type })
    const count = activeCount(state)

    return (
        <div className="page">
            <PageHead title="Keşfet">Türe, yıla ve süreye göre süz; beğendiğini listene ekle.</PageHead>
            <div className="flex flex-wrap items-center gap-2 border-b border-line pb-5">
                <Segmented<MediaType> label="Yapım türü" value={state.type} onChange={(type) => change({ type })} items={[{ value: 'film', label: 'Film' }, { value: 'dizi', label: 'Dizi' }]} />
                <Button icon={SlidersHorizontal} onClick={() => setOpen(true)} className="lg:hidden">
                    Süz{count > 0 && <span className="tabular-nums">({count})</span>}
                </Button>
                <span className="ml-auto flex items-center gap-1">
                    <select aria-label="Sıralama" className="field w-auto" value={state.sort} onChange={(e) => change({ sort: e.target.value as ExploreState['sort'] })}>
                        <option value="popularity">Popüler</option>
                        <option value="rating">En yüksek puanlı</option>
                        <option value="release_date">En yeni</option>
                        {state.type === 'film' && <option value="revenue">En çok hasılat</option>}
                    </select>
                    <IconButton label="Izgara görünümü" icon={LayoutGrid} aria-pressed={view === 'izgara'} active={view === 'izgara'} onClick={() => update({ gorunum: null })} className="size-11" />
                    <IconButton label="Liste görünümü" icon={List} aria-pressed={view === 'liste'} active={view === 'liste'} onClick={() => update({ gorunum: 'liste' })} className="size-11" />
                </span>
            </div>
            <div className="grid gap-10 pt-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
                <aside aria-label="Süzgeçler" className="hidden lg:block">
                    <div className="sticky top-20 max-h-[calc(100dvh-6rem)] overflow-y-auto pb-6 pr-3">
                        <FilterPanel state={state} onChange={change} />
                        {count > 0 && <Button size="sm" variant="quiet" onClick={reset} className="mt-5">Süzgeci temizle</Button>}
                    </div>
                </aside>
                <Results key={key} state={state} view={view} onReset={reset} />
            </div>
            {open && (
                <Dialog
                    title="Süz"
                    onClose={() => setOpen(false)}
                    footer={
                        <>
                            {count > 0 && <Button variant="quiet" onClick={reset}>Süzgeci temizle</Button>}
                            <Button variant="primary" onClick={() => setOpen(false)}>Sonuçları göster</Button>
                        </>
                    }
                >
                    <FilterPanel state={state} onChange={change} />
                </Dialog>
            )}
        </div>
    )
}

export default function Page() {
    return <Suspense fallback={<PageLoading />}><Explore /></Suspense>
}
