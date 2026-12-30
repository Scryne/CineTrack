'use client'
import SOURCES from '@/lib/sources'
import { cn } from '@/lib/utils'
import type { useSources } from './useSources'
import type { useSubtitles } from './useSubtitles'

const LANGUAGE_ORDER = (l: string) => (/^tr/i.test(l) ? 0 : 1)

export function Controls({ sources, subtitles }: { sources: ReturnType<typeof useSources>; subtitles: ReturnType<typeof useSubtitles> }) {
    const list = [...subtitles.list].sort((a, b) => LANGUAGE_ORDER(a.language) - LANGUAGE_ORDER(b.language))
    return (
        <div className="flex flex-wrap items-end gap-x-8 gap-y-4 border-b border-line py-4">
            <div role="group" aria-label="Kaynak" className="flex flex-wrap gap-2">
                {SOURCES.map((s, i) => {
                    const on = i === sources.index && !sources.allFailed
                    const off = sources.unavailable.has(s.id)
                    return (
                        <button
                            key={s.id}
                            type="button"
                            aria-pressed={on}
                            disabled={off && !on}
                            title={off ? 'Bu kaynağa şu an ulaşılamıyor' : undefined}
                            onClick={() => sources.choose(i)}
                            className={cn('min-h-10 rounded-control border px-3.5 text-sm font-semibold transition-colors disabled:opacity-45', on ? 'border-ink bg-ink text-sheet' : 'border-line text-ink-soft hover:border-ink-mute hover:text-ink')}
                        >
                            {s.name}
                        </button>
                    )
                })}
            </div>
            <div className="min-w-0">
                <label className="flex items-center gap-3">
                    <span className="text-sm font-semibold">Altyazı</span>
                    <select
                        className="field h-10 w-auto max-w-[16rem] text-sm"
                        value={subtitles.active ?? ''}
                        disabled={subtitles.searching || list.length === 0}
                        onChange={(e) => void subtitles.choose(e.target.value ? Number(e.target.value) : null)}
                    >
                        <option value="">{subtitles.searching ? 'Aranıyor…' : list.length ? 'Kapalı' : 'Bulunamadı'}</option>
                        {list.map((s) => (
                            <option key={s.id} value={s.id}>{s.languageName}, {s.downloadCount.toLocaleString('tr-TR')} indirme</option>
                        ))}
                    </select>
                </label>
                {subtitles.busy && <p role="status" className="mt-1 text-sm text-ink-mute">Altyazı açılıyor</p>}
                {subtitles.error && <p role="alert" className="mt-1 text-sm text-warn">{subtitles.error}</p>}
            </div>
        </div>
    )
}
