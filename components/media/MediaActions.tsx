'use client'
import { useState } from 'react'
import { Bookmark, Check, Play } from 'lucide-react'
import type { MediaRef } from '@/types'
import { toggleWatched, toggleWatchlist } from '@/lib/actions'
import { formatDate, isKnownDate } from '@/lib/dates'
import { mediaKey } from '@/lib/library'
import { useLibrary } from '@/hooks/useLibrary'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Organize } from './Organize'
import { RatingInput } from './RatingInput'

/** Künyedeki eylemler. Birincil eylem işaretlemektir; oynatıcı ikincildir. */
export function MediaActions({ item, play }: { item: MediaRef; play: { href: string; label: string } }) {
    const { data: lib } = useLibrary()
    const [busy, setBusy] = useState<'list' | 'seen' | null>(null)
    const key = mediaKey(item.type, item.id)
    const listed = lib?.inList.has(key) ?? false
    const at = lib?.watchedAt.get(key)
    const run = async (kind: 'list' | 'seen', action: () => Promise<unknown>) => {
        setBusy(kind)
        await action()
        setBusy(null)
    }
    return (
        <>
            <div className="mt-6 flex flex-wrap gap-2">
                <Button variant={at ? 'marked' : 'primary'} icon={Check} aria-pressed={Boolean(at)} busy={busy === 'seen'} disabled={!lib || busy !== null} onClick={() => lib && run('seen', () => toggleWatched(item, lib))}>
                    {item.type === 'film' ? (at ? 'İzledin' : 'İzledim') : at ? 'Diziyi izledin' : 'Diziyi izledim'}
                </Button>
                <Button icon={Bookmark} aria-pressed={listed} busy={busy === 'list'} disabled={!lib || busy !== null} onClick={() => lib && run('list', () => toggleWatchlist(item, lib))}>
                    {listed ? 'Listende' : 'Listeme ekle'}
                </Button>
                <Organize item={item} />
                <ButtonLink icon={Play} href={play.href}>{play.label}</ButtonLink>
            </div>
            {at && <p className="edge mt-2">{isKnownDate(at) ? `${formatDate(at)} tarihinde izledin` : 'İzledin, tarihi kayıtlı değil'}</p>}
            <div className="mt-5"><RatingInput item={item} /></div>
        </>
    )
}
