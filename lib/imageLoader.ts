'use client'
import { imageUrl } from './images'

/**
 * next/image yükleyicisi: afişler Vercel'in görsel iyileştiricisinden değil, TMDB'nin hazır boylarından gelir
 * (ücretsiz iyileştirme kotası harcanmaz, araya bir durak girmez).
 */
export default function tmdbLoader({ src, width }: { src: string; width: number }): string {
    return src.startsWith('/') && !src.startsWith('/icons/') ? imageUrl(src, width) : src
}
