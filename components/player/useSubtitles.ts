'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { getSubtitleDownloadUrl, loadSubtitleAsBlob, searchSubtitles } from '@/lib/subtitles'
import { useAsync } from '@/hooks/useAsync'
import type { SubtitleSearchParams } from '@/types/player'

export interface Cue { startTime: number; endTime: number; text: string }

function parse(vttText: string): Promise<Cue[]> {
    return new Promise((resolve, reject) => {
        const worker = new Worker('/subtitlesWorker.js')
        worker.onmessage = (e: MessageEvent<{ cues: Cue[] }>) => {
            worker.terminate()
            resolve(e.data.cues)
        }
        worker.onerror = (e) => {
            worker.terminate()
            reject(new Error(e.message))
        }
        worker.postMessage({ vttText })
    })
}

export function useSubtitles(params: SubtitleSearchParams) {
    const { data: list = [], loading: searching } = useAsync(`altyazi:${params.type}:${params.tmdbId}:${params.season}:${params.episode}`, () => searchSubtitles(params))
    const [active, setActive] = useState<number | null>(null)
    const [cues, setCues] = useState<Cue[]>([])
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const turn = useRef(0)
    useEffect(() => () => void turn.current++, [])

    const choose = useCallback(async (id: number | null) => {
        const mine = ++turn.current
        setActive(id)
        setCues([])
        setError(null)
        setBusy(id !== null)
        if (id === null) return
        let blob: string | null = null
        try {
            const file = list.find((s) => s.id === id)?.files[0]
            const url = file && (await getSubtitleDownloadUrl(file.fileId))
            blob = url ? await loadSubtitleAsBlob(url) : null
            const parsed = blob ? await parse(await (await fetch(blob)).text()) : []
            if (mine !== turn.current) return
            if (parsed.length) setCues(parsed)
            else {
                setActive(null)
                setError('Bu altyazı açılamadı. Listeden başka birini seç.')
            }
        } catch {
            if (mine !== turn.current) return
            setActive(null)
            setError('Bu altyazı açılamadı. Listeden başka birini seç.')
        } finally {
            if (blob) URL.revokeObjectURL(blob)
            if (mine === turn.current) setBusy(false)
        }
    }, [list])

    return { list, searching, active, cues, busy, error, choose }
}
