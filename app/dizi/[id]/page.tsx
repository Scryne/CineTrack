import { notFound } from 'next/navigation'
import { SeriesDetail } from '@/components/series/SeriesDetail'
import { isId, mediaMetadata } from '@/lib/pageMeta'

type Props = { params: Promise<{ id: string }> }

export const generateMetadata = async ({ params }: Props) => mediaMetadata('tv', (await params).id, 'Dizi')

export default async function Page({ params }: Props) {
    const { id } = await params
    if (!isId(id)) notFound()
    return <SeriesDetail id={id} />
}
