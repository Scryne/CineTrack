'use client'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Bookmark, Loader2, Maximize, Minus, Plus, RotateCcw, WifiOff } from 'lucide-react'
import SOURCES, { markSourceBlocked } from '@/lib/sources'
import { logger } from '@/lib/logger'
import { Button, IconButton } from '@/components/ui/Button'
import { notify, notifyError } from '@/components/ui/notify'
import type { useSources } from './useSources'
import type { Cue, useSubtitles } from './useSubtitles'

/** Bu süreden sonra kaynak "yavaş" sayılır: katman çekilir, sonraki kaynak önerilir. */
const SLOW_SOURCE_MS = 10_000

const online = (cb: () => void) => {
    window.addEventListener('online', cb)
    window.addEventListener('offline', cb)
    return () => {
        window.removeEventListener('online', cb)
        window.removeEventListener('offline', cb)
    }
}

interface Props {
    url: string
    title: string
    sources: ReturnType<typeof useSources>
    subtitles: ReturnType<typeof useSubtitles>
    onLoaded: () => void
    listed: boolean
    onList: () => void
    children?: ReactNode
}

export function Player({ url, title, sources, subtitles, onLoaded, listed, onList, children }: Props) {
    const box = useRef<HTMLDivElement>(null)
    const isOnline = useSyncExternalStore(online, () => navigator.onLine, () => true)

    const toggleFullscreen = useCallback(() => {
        const action = document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen?.()
        action?.catch((e: unknown) => {
            logger.error('Tam ekran açılamadı', e)
            notifyError('Tarayıcı tam ekrana izin vermedi.')
        })
    }, [])

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const el = e.target
            if (e.key.toLowerCase() !== 'f' || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return
            if (el instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return
            toggleFullscreen()
        }
        document.addEventListener('keydown', onKey)
        return () => document.removeEventListener('keydown', onKey)
    }, [toggleFullscreen])

    // Kaynağın açtığı reklam pencereleri bu sayfadan açılamaz.
    useEffect(() => {
        const original = window.open
        let quiet = 0
        window.open = () => {
            if (Date.now() > quiet) {
                quiet = Date.now() + 5000
                notify('Reklam penceresi engellendi')
            }
            return null
        }
        return () => {
            window.open = original
        }
    }, [])

    return (
        <div ref={box} className="relative flex aspect-video w-full items-center justify-center overflow-hidden bg-black text-white">
            {sources.allFailed ? (
                <div role="alert" className="flex max-w-md flex-col items-center gap-3 p-6 text-center">
                    <WifiOff size={28} aria-hidden />
                    <p className="text-title font-semibold">Hiçbir kaynak açılmadı</p>
                    <p className="text-white/75 max-sm:hidden">Kaynaklar üçüncü taraflara ait; bazen hepsi birden kapanır. Biraz sonra yeniden dene.</p>
                    <div className="mt-1 flex flex-wrap justify-center gap-2">
                        <Button size="sm" icon={RotateCcw} onClick={() => sources.choose(0)}>Baştan dene</Button>
                        <Button size="sm" icon={Bookmark} aria-pressed={listed} onClick={onList}>{listed ? 'Listende' : 'Listeme ekle'}</Button>
                    </div>
                </div>
            ) : (
                <Frame key={`${url}#${sources.attempt}`} url={url} title={title} sourceId={SOURCES[sources.index].id} onLoaded={onLoaded} onFail={sources.next} />
            )}
            {!isOnline && <p role="alert" className="absolute inset-x-0 top-0 z-20 bg-black/85 py-2 text-center text-sm font-semibold">İnternet bağlantın kesildi</p>}
            {subtitles.cues.length > 0 && !sources.allFailed && <Subtitles key={`${subtitles.active}#${sources.attempt}`} cues={subtitles.cues} />}
            {children}
            <IconButton label="Tam ekran (F)" icon={Maximize} onClick={toggleFullscreen} className="absolute right-2 top-2 z-20 bg-black/60 text-white hover:bg-black/85 hover:text-white" />
        </div>
    )
}

function Frame({ url, title, sourceId, onLoaded, onFail }: { url: string; title: string; sourceId: string; onLoaded: () => void; onFail: () => void }) {
    const [state, setState] = useState<'loading' | 'slow' | 'ready'>('loading')
    // iframe `load` olayı gömülü sayfanın bütün alt kaynakları inene dek gelmez; katman süresiz kalırsa hazır oynatıcıyı örter.
    useEffect(() => {
        const timer = setTimeout(() => setState((s) => (s === 'loading' ? 'slow' : s)), SLOW_SOURCE_MS)
        return () => clearTimeout(timer)
    }, [])
    return (
        <>
            {/* Üst reklam alanı: iframe'in üst %15'i tıklanmaz. */}
            <div className="absolute inset-x-0 top-0 z-10 h-[15%]" onClick={(e) => e.stopPropagation()} />
            <iframe
                src={url}
                title={title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                allowFullScreen
                referrerPolicy="origin"
                className="size-full border-0 bg-black"
                onLoad={() => {
                    setState('ready')
                    onLoaded()
                }}
                onError={() => {
                    markSourceBlocked(sourceId)
                    onFail()
                }}
            />
            {state === 'loading' && (
                <div role="status" className="absolute inset-0 z-10 flex items-center justify-center gap-3 bg-black/85">
                    <Loader2 size={24} aria-hidden className="animate-spin" /> Kaynak açılıyor
                </div>
            )}
            {state === 'slow' && (
                <div role="status" className="absolute bottom-3 left-1/2 z-20 flex w-max max-w-[92%] -translate-x-1/2 items-center gap-3 rounded-control bg-black/90 py-1.5 pl-4 pr-1.5 text-sm">
                    Kaynak geç yanıt veriyor. Görüntü gelmezse sıradakini dene.
                    <Button size="sm" onClick={onFail}>Sonraki kaynak</Button>
                </div>
            )}
        </>
    )
}

/**
 * Gömülü oynatıcı konumunu bildirmez; altyazı kendi saatiyle akar. Saat, altyazı seçilince başlar; kullanıcı
 * kaydırabilir ya da filmin başladığı anda sıfırlayabilir.
 */
function Subtitles({ cues }: { cues: Cue[] }) {
    const [text, setText] = useState('')
    const [offset, setOffset] = useState(0)
    const [start, setStart] = useState(() => performance.now())
    useEffect(() => {
        const timer = setInterval(() => {
            const at = (performance.now() - start) / 1000 + offset
            setText(cues.find((c) => at >= c.startTime && at <= c.endTime)?.text.replace(/<[^>]+>/g, '') ?? '')
        }, 100)
        return () => clearInterval(timer)
    }, [cues, offset, start])
    const shift = (d: number) => setOffset((o) => Math.round((o + d) * 10) / 10)
    return (
        <>
            {text && (
                <div className="pointer-events-none absolute inset-x-0 bottom-[14%] z-10 flex justify-center px-4">
                    <p className="whitespace-pre-line rounded-frame bg-black/75 px-3 py-1 text-center text-base font-medium leading-snug sm:text-xl">{text}</p>
                </div>
            )}
            <div role="group" aria-label="Altyazı zamanı" className="absolute left-2 top-2 z-20 flex items-center rounded-control bg-black/60 text-sm">
                <IconButton label="Altyazıyı 0,5 sn geciktir" icon={Minus} onClick={() => shift(-0.5)} className="text-white hover:bg-black/60 hover:text-white" />
                <span aria-live="polite" className="min-w-14 text-center font-semibold tabular-nums">{offset > 0 && '+'}{offset.toLocaleString('tr-TR', { minimumFractionDigits: 1 })} sn</span>
                <IconButton label="Altyazıyı 0,5 sn öne al" icon={Plus} onClick={() => shift(0.5)} className="text-white hover:bg-black/60 hover:text-white" />
                <IconButton label="Altyazıyı şimdi baştan başlat" icon={RotateCcw} onClick={() => { setOffset(0); setStart(performance.now()) }} className="text-white hover:bg-black/60 hover:text-white" />
            </div>
        </>
    )
}
