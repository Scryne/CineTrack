import { notFound } from 'next/navigation'
import { SeasonDetail } from '@/components/series/SeasonDetail'
import { isId, mediaMetadata } from '@/lib/pageMeta'

type Props = { params: Promise<{ id: string; seasonId: string }> }

export async function generateMetadata({ params }: Props) {
    const { id, seasonId } = await params
    return mediaMetadata('tv', id, 'Sezon', seasonId === '0' ? ', özel bölümler' : `, ${seasonId}. sezon`)
}

export default async function Page({ params }: Props) {
    const { id, seasonId } = await params
    if (!isId(id) || !/^\d{1,4}$/.test(seasonId)) notFound()
    return <SeasonDetail id={id} number={Number(seasonId)} />
}
