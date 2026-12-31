import { noonOf, UNKNOWN_DATE } from './dates'

/** Toplu işaretlemede izleme tarihi: bugün, bölümün yayın günü ya da bilinmiyor. */
export type When = 'bugun' | 'yayin' | 'bilinmiyor'

export interface WhenQuestion {
    title: string
    count: number
}

type Asker = (question: WhenQuestion) => Promise<When | null>
let asker: Asker | null = null

/** Pencereyi çizen bileşen kendini buraya bağlar (components/layout/WhenDialog.tsx). */
export function setAsker(next: Asker | null) {
    asker = next
}

/** Vazgeçilirse null. Tek bölümde sorulmaz: "şimdi izledim" demektir. */
export const askWhen = (question: WhenQuestion): Promise<When | null> =>
    question.count > 1 && asker ? asker(question) : Promise.resolve('bugun')

/** Yazılacak tarih; `undefined` "şimdi" demektir. */
export const dateFor = (when: When, airDate: string | null | undefined): string | undefined =>
    when === 'bugun' ? undefined : when === 'yayin' ? noonOf(airDate) : UNKNOWN_DATE
