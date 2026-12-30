import { notFound } from 'next/navigation'
import { FilmDetail } from '@/components/media/FilmDetail'
import { isId, mediaMetadata } from '@/lib/pageMeta'

type Props = { params: Promise<{ id: string }> }

export const generateMetadata = async ({ params }: Props) => mediaMetadata('movie', (await params).id, 'Film')

export default async function Page({ params }: Props) {
    const { id } = await params
    if (!isId(id)) notFound()
    return <FilmDetail id={id} />
}
