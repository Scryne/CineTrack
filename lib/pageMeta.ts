import type { Metadata } from 'next'
import { imageUrl } from './images'
import { getMeta } from './tmdbServer'

/** Paylaşılan bağlantı yapımın adıyla ve görseliyle görünür. TMDB'ye ulaşılamazsa sayfa yine açılır. */
export async function mediaMetadata(kind: 'movie' | 'tv' | 'person', id: string, fallback: string, suffix = ''): Promise<Metadata> {
    const meta = await getMeta(kind, id).catch(() => null)
    if (!meta?.title) return { title: fallback }
    const title = `${meta.title}${meta.year ? ` (${meta.year})` : ''}${suffix}`
    const description = meta.description ? `${meta.description.slice(0, 180)}${meta.description.length > 180 ? '…' : ''}` : undefined
    return {
        title,
        description,
        openGraph: { title, description, images: meta.image ? [imageUrl(meta.image, 780)] : ['/og.png'] },
    }
}

export const isId = (id: string) => /^\d{1,10}$/.test(id)
