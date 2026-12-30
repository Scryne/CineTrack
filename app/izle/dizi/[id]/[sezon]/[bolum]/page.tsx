import { notFound } from 'next/navigation'
import { WatchEpisode } from '@/components/player/WatchEpisode'
import { isId, mediaMetadata } from '@/lib/pageMeta'

type Props = { params: Promise<{ id: string; sezon: string; bolum: string }> }

export async function generateMetadata({ params }: Props) {
    const { id, sezon, bolum } = await params
    return mediaMetadata('tv', id, 'İzle', `, S${sezon} B${bolum}`)
}

export default async function Page({ params }: Props) {
    const { id, sezon, bolum } = await params
    if (!isId(id) || !/^\d{1,4}$/.test(sezon) || !/^\d{1,5}$/.test(bolum)) notFound()
    return <WatchEpisode id={id} season={Number(sezon)} episode={Number(bolum)} />
}
