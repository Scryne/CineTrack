'use client'
import { useMemo, useState, type ReactNode } from 'react'
import type { Library } from '@/lib/library'
import type { TrackedSeries } from '@/hooks/useTracked'
import { useMedia } from '@/hooks/useMedia'
import { NextPanel } from '@/components/city/NextPanel'
import { Sky } from '@/components/city/Sky'
import { Skyline } from '@/components/city/Skyline'
import { Street } from '@/components/city/Street'

/** Bugün sayfasının sahnesi: gök (filmler), uzak siluet (diğer diziler), sokak (izlenmekte olanlar) ve sıradaki bölüm. */
export function CityScene({ lib, street, far, loading, label, children }: {
    lib: Library | null
    street: TrackedSeries[]
    far: TrackedSeries[]
    loading: boolean
    label: string
    children: ReactNode
}) {
    const [picked, setPicked] = useState<string | null>(null)
    const wide = useMedia('(min-width: 1024px)')
    // Son bölümü işaretlenen dizi sokaktan hemen kaybolmaz: penceresinin yandığı görülür.
    const shown = useMemo(() => {
        const kept = picked && !street.some((s) => s.id === picked) ? far.find((s) => s.id === picked) : undefined
        return kept ? [kept, ...street] : street
    }, [street, far, picked])
    const rest = useMemo(() => far.filter((s) => s.id !== picked), [far, picked])
    const selected = shown.find((s) => s.id === picked) ?? shown[0]
    if (selected && picked === null) setPicked(selected.id)

    return (
        <section aria-label="Şehrin" className="sahne">
            <Sky films={lib?.watched.filter((w) => w.type === 'film').length ?? 0} />
            <div className="page sahne-ust">
                <div className="min-w-0">{children}</div>
                {selected && lib ? <NextPanel item={selected} lib={lib} /> : loading && <div className="skeleton h-44 rounded-panel lg:h-80" />}
            </div>
            <div className="sahne-alt">
                <Skyline series={rest} height={wide ? 190 : 110} limit={wide ? 40 : 14} />
                {lib && shown.length > 0 ? (
                    <Street items={shown} lib={lib} selected={selected?.id ?? null} onSelect={setPicked} height={wide ? 290 : 188} label={label} />
                ) : (
                    <div aria-hidden className="sokak bos-sokak" />
                )}
            </div>
        </section>
    )
}
