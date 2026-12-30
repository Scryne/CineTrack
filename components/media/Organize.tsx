'use client'
import { useState, type FormEvent } from 'react'
import { ListPlus, Plus, X } from 'lucide-react'
import type { MediaRef } from '@/types'
import { createList, setInList, setTag } from '@/lib/actions'
import { fold } from '@/lib/utils'
import { useLibrary } from '@/hooks/useLibrary'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'

/** Özel listeler ve etiketler. */
export function Organize({ item }: { item: MediaRef }) {
    const { data: lib } = useLibrary()
    const [open, setOpen] = useState(false)
    const [list, setList] = useState('')
    const [tag, setTagText] = useState('')
    const [busy, setBusy] = useState(false)
    if (!lib) return <Button icon={ListPlus} disabled>Liste ve etiket</Button>

    const tags = lib.tags.filter((t) => t.tmdb_id === item.id && t.type === item.type).map((t) => t.tag)
    const has = (id: string) => lib.lists.find((l) => l.id === id)?.items.some((i) => i.id === item.id && i.type === item.type) ?? false
    const count = lib.lists.filter((l) => has(l.id)).length + tags.length
    const run = async (action: () => Promise<boolean>) => {
        setBusy(true)
        const ok = await action()
        setBusy(false)
        return ok
    }
    const addList = async (e: FormEvent) => {
        e.preventDefault()
        const name = list.trim()
        if (!name || lib.lists.some((l) => fold(l.name) === fold(name))) return
        if (await run(() => createList(name))) setList('')
    }
    const addTag = async (e: FormEvent) => {
        e.preventDefault()
        const typed = tag.trim()
        // Aynı etiket başka yapımda farklı yazıldıysa ilk yazım kullanılır.
        const value = lib.tags.find((t) => fold(t.tag) === fold(typed))?.tag ?? typed
        if (!value) return
        if (tags.includes(value) || (await run(() => setTag(item, value, true)))) setTagText('')
    }
    const known = [...new Set(lib.tags.map((t) => t.tag))].filter((t) => !tags.includes(t))

    return (
        <>
            <Button icon={ListPlus} onClick={() => setOpen(true)}>Liste ve etiket{count > 0 && <span className="tabular-nums text-ink-mute">{count}</span>}</Button>
            {open && (
                <Dialog title={item.title} description="Kendi listelerine ekle, etiketle." onClose={() => setOpen(false)}>
                    <h3 className="font-semibold">Listelerim</h3>
                    {lib.lists.length > 0 ? (
                        <ul className="mt-1">
                            {lib.lists.map((l) => (
                                <li key={l.id}>
                                    <label className="flex min-h-11 cursor-pointer items-center gap-3">
                                        <input type="checkbox" checked={has(l.id)} disabled={busy} onChange={(e) => run(() => setInList(l.id, item, e.target.checked))} className="size-5 accent-ink" />
                                        <span className="min-w-0 flex-1 truncate">{l.name}</span>
                                        <span className="edge">{l.items.length}</span>
                                    </label>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="mt-1 text-ink-soft">Henüz özel listen yok.</p>
                    )}
                    <form onSubmit={addList} className="mt-2 flex gap-2">
                        <input className="field" value={list} onChange={(e) => setList(e.target.value)} maxLength={60} aria-label="Yeni liste adı" placeholder="Yeni liste adı" />
                        <Button type="submit" icon={Plus} disabled={!list.trim() || busy}>Oluştur</Button>
                    </form>
                    <h3 className="mt-6 font-semibold">Etiketler</h3>
                    {tags.length > 0 && (
                        <ul className="mt-2 flex flex-wrap gap-2">
                            {tags.map((t) => (
                                <li key={t}>
                                    <button type="button" disabled={busy} onClick={() => run(() => setTag(item, t, false))} aria-label={`${t} etiketini kaldır`} className="inline-flex min-h-10 items-center gap-1.5 rounded-control bg-well px-3 text-sm font-medium hover:bg-line">
                                        {t} <X size={14} aria-hidden />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                    <form onSubmit={addTag} className="mt-2 flex gap-2">
                        <input className="field" list="etiketler" value={tag} onChange={(e) => setTagText(e.target.value)} maxLength={40} aria-label="Yeni etiket" placeholder="ör. yağmurlu gün" />
                        <datalist id="etiketler">{known.map((t) => <option key={t} value={t} />)}</datalist>
                        <Button type="submit" icon={Plus} disabled={!tag.trim() || busy}>Ekle</Button>
                    </form>
                </Dialog>
            )}
        </>
    )
}
