'use client'
import { useEffect, useRef, useState } from 'react'
import { setAsker, type When, type WhenQuestion } from '@/lib/when'
import { Dialog } from '@/components/ui/Dialog'

const CHOICES: { value: When; label: string; note: string }[] = [
    { value: 'bugun', label: 'Bugün izledim', note: 'Günlüğüne ve yıl özetine bugünün tarihiyle girer.' },
    { value: 'yayin', label: 'Yayınlandıkça izledim', note: 'Her bölüm kendi yayın gününe yazılır.' },
    { value: 'bilinmiyor', label: 'Tarihini bilmiyorum', note: 'İzlendi sayılır, ama günlüğe ve yıl özetine girmez.' },
]

/** Birden çok bölüm bir kerede işaretlenirken ne zaman izlendiğini sorar. */
export function WhenDialog() {
    const [question, setQuestion] = useState<WhenQuestion | null>(null)
    const resolve = useRef<((when: When | null) => void) | null>(null)

    useEffect(() => {
        setAsker(
            (next) =>
                new Promise((done) => {
                    resolve.current?.(null)
                    resolve.current = done
                    setQuestion(next)
                })
        )
        return () => setAsker(null)
    }, [])

    const answer = (when: When | null) => {
        resolve.current?.(when)
        resolve.current = null
        setQuestion(null)
    }
    if (!question) return null
    return (
        <Dialog title="Ne zaman izledin?" description={question.title} onClose={() => answer(null)}>
            <ul className="flex flex-col gap-2 pt-1">
                {CHOICES.map((c) => (
                    <li key={c.value}>
                        <button type="button" onClick={() => answer(c.value)} className="choice">
                            <span className="font-semibold">{c.label}</span>
                            <span className="text-sm text-ink-soft">{c.note}</span>
                        </button>
                    </li>
                ))}
            </ul>
        </Dialog>
    )
}
