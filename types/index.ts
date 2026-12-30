export type MediaType = 'film' | 'dizi'

/** Arşive yazılan her kaydın ortak künyesi. */
export interface MediaRef {
    id: string
    type: MediaType
    title: string
    posterPath: string | null
}
