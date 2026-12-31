'use client'
import toast from 'react-hot-toast'

const DURATION = 6000

/** Kısa bildirim; geri alınabilir eylemde "Geri al" düğmesi taşır. */
export function notify(message: string, undo?: () => Promise<unknown>) {
    toast(
        (t) => (
            <span className="flex items-center gap-3">
                <span>{message}</span>
                {undo && (
                    <button
                        type="button"
                        className="-my-2 -mr-2 min-h-11 shrink-0 rounded-control px-2.5 font-semibold underline underline-offset-4"
                        onClick={() => {
                            toast.dismiss(t.id)
                            undo().catch(() => notifyError('Geri alınamadı. Yeniden dene.'))
                        }}
                    >
                        Geri al
                    </button>
                )}
            </span>
        ),
        { id: message, duration: undo ? DURATION : 3500 }
    )
}

export function notifyError(message: string) {
    toast(message, { id: message, duration: DURATION, ariaProps: { role: 'alert', 'aria-live': 'assertive' }, className: 'toast-error' })
}
