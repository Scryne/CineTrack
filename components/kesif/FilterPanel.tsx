'use client'
import { useState } from 'react'
import { genresFor } from '@/lib/genres'
import { cn } from '@/lib/utils'
import { Segmented } from '@/components/ui/Tabs'
import { isYear, LANGUAGES, type ExploreState } from './filters'

const chip = (on: boolean) =>
    cn('min-h-10 rounded-control border px-3 text-sm font-semibold transition-colors', on ? 'border-ink bg-ink text-sheet' : 'border-line text-ink-soft hover:border-ink-mute hover:text-ink')

/** Süzgeçler. Her değişiklik hemen uygulanır; ayrı bir "uygula" adımı yok. */
export function FilterPanel({ state, onChange }: { state: ExploreState; onChange: (patch: Partial<ExploreState>) => void }) {
    return (
        <div className="flex flex-col gap-6">
            <fieldset>
                <legend className="mb-2 font-semibold">Tür</legend>
                <div className="flex flex-wrap gap-2">
                    {genresFor(state.type).map((g) => {
                        const on = state.genres.includes(g.key)
                        return (
                            <button key={g.key} type="button" aria-pressed={on} className={chip(on)} onClick={() => onChange({ genres: on ? state.genres.filter((k) => k !== g.key) : [...state.genres, g.key] })}>
                                {g.name}
                            </button>
                        )
                    })}
                </div>
                {state.genres.length > 1 && <p className="mt-2 text-sm text-ink-mute">Seçili türlerin hepsini taşıyanlar.</p>}
            </fieldset>
            <fieldset>
                <legend className="mb-2 font-semibold">Yıl</legend>
                <div className="flex items-center gap-2">
                    <Year key={`a${state.from}`} label="İlk yıl" placeholder="1990" value={state.from} onCommit={(from) => onChange({ from })} />
                    <span aria-hidden className="text-ink-mute">–</span>
                    <Year key={`b${state.to}`} label="Son yıl" placeholder={String(new Date().getFullYear())} value={state.to} onCommit={(to) => onChange({ to })} />
                </div>
            </fieldset>
            <div>
                <p aria-hidden className="mb-2 font-semibold">TMDB puanı</p>
                <Segmented label="TMDB puanı" value={state.rating} onChange={(rating) => onChange({ rating })} items={[{ value: '', label: 'Hepsi' }, { value: '7', label: '7 ve üstü' }, { value: '8', label: '8 ve üstü' }]} />
            </div>
            {state.type === 'film' && (
                <div>
                    <p aria-hidden className="mb-2 font-semibold">Süre</p>
                    <Segmented label="Süre" value={state.runtime} onChange={(runtime) => onChange({ runtime })} items={[{ value: '', label: 'Hepsi' }, { value: 'kisa', label: 'Kısa' }, { value: 'normal', label: 'Orta' }, { value: 'uzun', label: 'Uzun' }]} />
                    <p className="mt-2 text-sm text-ink-mute">Kısa 90 dakikaya kadar, uzun 150 dakikadan sonra.</p>
                </div>
            )}
            <label className="block">
                <span className="mb-2 block font-semibold">Özgün dil</span>
                <select className="field" value={state.language} onChange={(e) => onChange({ language: e.target.value })}>
                    <option value="">Bütün diller</option>
                    {LANGUAGES.map(([k, name]) => <option key={k} value={k}>{name}</option>)}
                </select>
            </label>
        </div>
    )
}

function Year({ label, value, placeholder, onCommit }: { label: string; value: string; placeholder: string; onCommit: (v: string) => void }) {
    const [text, setText] = useState(value)
    const bad = text !== '' && !isYear(text)
    const commit = () => !bad && text !== value && onCommit(text)
    return (
        <input
            className={cn('field tabular-nums', bad && 'border-warn')}
            inputMode="numeric"
            maxLength={4}
            aria-label={label}
            aria-invalid={bad}
            placeholder={placeholder}
            value={text}
            onChange={(e) => setText(e.target.value.replace(/\D/g, ''))}
            onBlur={commit}
            onKeyDown={(e) => e.key === 'Enter' && commit()}
        />
    )
}
