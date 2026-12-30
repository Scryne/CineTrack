import { notFound } from 'next/navigation'
import { PersonDetail } from '@/components/media/PersonDetail'
import { isId, mediaMetadata } from '@/lib/pageMeta'

type Props = { params: Promise<{ id: string }> }

export const generateMetadata = async ({ params }: Props) => mediaMetadata('person', (await params).id, 'Kişi')

export default async function Page({ params }: Props) {
    const { id } = await params
    if (!isId(id)) notFound()
    return <PersonDetail id={id} />
}
