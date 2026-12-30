import { notFound } from 'next/navigation'
import { WatchFilm } from '@/components/player/WatchFilm'
import { isId, mediaMetadata } from '@/lib/pageMeta'

type Props = { params: Promise<{ id: string }> }

export const generateMetadata = async ({ params }: Props) => mediaMetadata('movie', (await params).id, 'İzle', ', izle')

export default async function Page({ params }: Props) {
    const { id } = await params
    if (!isId(id)) notFound()
    return <WatchFilm id={id} />
}
