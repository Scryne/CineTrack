'use client'
import Image from 'next/image'
import { useState } from 'react'
import { imagePath } from '@/lib/images'
import { cn } from '@/lib/utils'

/** Afiş baskısı. Görseli olmayan ya da gelmeyen yapım adıyla görünür. */
export function Poster({ path, title, sizes = '160px', priority = false, className }: {
    path: string | null | undefined
    title: string
    sizes?: string
    priority?: boolean
    className?: string
}) {
    const [failed, setFailed] = useState<string | null>(null)
    const src = imagePath(path)
    return (
        <span className={cn('relative block aspect-[2/3] w-full overflow-hidden rounded-frame bg-well shadow-print', className)}>
            {src && failed !== src ? (
                <Image src={src} alt="" fill sizes={sizes} preload={priority} onError={() => setFailed(src)} className="object-cover" />
            ) : (
                <span aria-hidden className="condensed absolute inset-0 flex items-end p-2 text-sm font-semibold leading-tight text-ink-soft [overflow-wrap:anywhere]">
                    {title}
                </span>
            )}
        </span>
    )
}

/** Yatay kare: sahne görseli ya da bölüm karesi. */
export function Still({ path, title, sizes = '320px', priority = false, className }: {
    path: string | null | undefined
    title: string
    sizes?: string
    priority?: boolean
    className?: string
}) {
    const [failed, setFailed] = useState<string | null>(null)
    const src = imagePath(path)
    return (
        <span className={cn('relative block aspect-video w-full overflow-hidden rounded-frame bg-well', className)}>
            {src && failed !== src ? (
                <Image src={src} alt="" fill sizes={sizes} preload={priority} onError={() => setFailed(src)} className="object-cover" />
            ) : (
                <span aria-hidden className="condensed absolute inset-0 flex items-end p-3 text-sm font-semibold text-ink-mute">
                    {title}
                </span>
            )}
        </span>
    )
}
