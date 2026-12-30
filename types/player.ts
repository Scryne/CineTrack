export type Source = {
    id: string
    name: string
    getMovieUrl: (tmdbId: string) => string
    getEpisodeUrl: (tmdbId: string, season: number, episode: number) => string
    isAvailable: boolean
}

// --- OpenSubtitles API Types ---

export type SubtitleSearchParams = {
    tmdbId: string
    type: 'film' | 'dizi'
    season?: number
    episode?: number
    languages?: string[]
}

export type SubtitleFile = {
    fileId: number
    fileName: string
    url?: string
}

export type SubtitleResult = {
    id: number
    language: string
    languageName: string
    rating: number
    downloadCount: number
    files: SubtitleFile[]
}
