'use client'
import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { IconButton } from './Button'

/**
 * Pencere. Yerel <dialog> kullanılır: odak içeride kalır, Esc kapatır, kapanınca odak açan düğmeye döner ve sayfanın
 * geri kalanı ekran okuyucuya kapanır.
 */
export function Dialog({
    title,
    description,
    onClose,
    children,
    footer,
    wide = false,
}: {
    title: string
    description?: string
    onClose: () => void
    children?: ReactNode
    footer?: ReactNode
    wide?: boolean
}) {
    const ref = useRef<HTMLDialogElement>(null)
    const id = useId()

    useLayoutEffect(() => {
        const dialog = ref.current
        const opener = document.activeElement
        dialog?.showModal()
        return () => {
            dialog?.close()
            // Açan düğme o an kapalıysa tarayıcı odağı geri veremez; açılınca biz veririz.
            setTimeout(() => document.activeElement === document.body && opener instanceof HTMLElement && opener.focus(), 80)
        }
    }, [])

    return (
        <dialog
            ref={ref}
            aria-labelledby={`${id}-t`}
            aria-describedby={description ? `${id}-d` : undefined}
            onCancel={(e) => {
                e.preventDefault()
                onClose()
            }}
            onClick={(e) => e.target === ref.current && onClose()}
            className={cn(
                'm-auto max-h-[88dvh] w-[calc(100vw-2rem)] overflow-hidden rounded-panel bg-sheet p-0 text-ink shadow-window max-sm:mb-4',
                wide ? 'max-w-2xl' : 'max-w-md'
            )}
        >
            <div className="flex max-h-[88dvh] flex-col">
                <header className="flex items-start gap-3 p-5 pb-3">
                    <div className="min-w-0 flex-1">
                        <h2 id={`${id}-t`} className="text-title">
                            {title}
                        </h2>
                        {description && (
                            <p id={`${id}-d`} className="mt-1 text-[0.9375rem] text-ink-soft">
                                {description}
                            </p>
                        )}
                    </div>
                    <IconButton label="Kapat" icon={X} onClick={onClose} className="-mr-2 -mt-1.5" />
                </header>
                {children && <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pb-5">{children}</div>}
                {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-line p-4">{footer}</footer>}
            </div>
        </dialog>
    )
}
