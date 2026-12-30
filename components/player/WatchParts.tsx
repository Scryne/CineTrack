'use client'
import Link from 'next/link'
import { useState, type ReactNode } from 'react'
import { Bookmark, Check, ChevronLeft } from 'lucide-react'
import type { MediaRef } from '@/types'
import { toggleWatched, toggleWatchlist } from '@/lib/actions'
import { formatMinutes } from '@/lib/dates'
import { mediaKey } from '@/lib/library'
import { useLibrary } from '@/hooks/useLibrary'
import { Logo } from '@/components/layout/Logo'
import { Button } from '@/components/ui/Button'

/** Oynatıcı sayfası iki temada da karanlıktır. */
export const WatchShell = ({ children, ...touch }: { children: ReactNode } & Pick<React.ComponentProps<'div'>, 'onTouchStart' | 'onTouchEnd'>) => (
    <div data-theme="dark" className="min-h-dvh bg-paper pb-16 text-ink" {...touch}>{children}</div>
)

export function WatchBar({ back, title, sub, children }: { back: string; title: string; sub?: string; children?: ReactNode }) {
    return (
        <header className="page flex min-h-16 items-center gap-3 py-2">
            <Link href={back} className="-ml-2 flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-control px-1 hover:text-ink">
                <ChevronLeft size={20} aria-hidden className="shrink-0 text-ink-mute" />
                <span className="min-w-0">
                    <span className="condensed block truncate font-semibold leading-tight">{title}</span>
                    {sub && <span className="edge block truncate">{sub}</span>}
                </span>
                <span className="sr-only">: ayrıntı sayfasına dön</span>
            </Link>
            {children}
            <Link href="/" aria-label="CineTrack, Bugün" className="hidden size-11 items-center justify-center sm:flex"><Logo className="size-6" /></Link>
        </header>
    )
}

export const ResumeNote = ({ seconds }: { seconds: number }) =>
    seconds > 120 ? (
        <p className="mt-4 max-w-prose text-[0.9375rem] text-ink-soft">
            Bunu daha önce {formatMinutes(seconds / 60)} açık tuttun. Kaynaklar konumu bildirmiyor; kaldığın yeri oynatıcının çubuğundan bul.
        </p>
    ) : null

export function WatchActions({ item }: { item: MediaRef }) {
    const { data: lib } = useLibrary()
    const [busy, setBusy] = useState(false)
    const key = mediaKey(item.type, item.id)
    const seen = lib?.watchedAt.has(key) ?? false
    const listed = lib?.inList.has(key) ?? false
    const noun = item.type === 'film' ? 'Filmi' : 'Diziyi'
    const run = async (action: () => Promise<unknown>) => {
        setBusy(true)
        await action()
        setBusy(false)
    }
    return (
        <>
            <Button variant={seen ? 'marked' : 'secondary'} icon={Check} aria-pressed={seen} disabled={!lib || busy} onClick={() => lib && run(() => toggleWatched(item, lib))}>
                {seen ? `${noun} izledin` : `${noun} izledim`}
            </Button>
            <Button icon={Bookmark} aria-pressed={listed} disabled={!lib || busy} onClick={() => lib && run(() => toggleWatchlist(item, lib))}>
                {listed ? 'Listende' : 'Listeme ekle'}
            </Button>
        </>
    )
}
