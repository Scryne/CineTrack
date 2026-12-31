/** Marka: iki bina, ışığı yanan bir pencere. */
export const Logo = ({ className = 'size-7' }: { className?: string }) => (
    <svg viewBox="0 0 32 32" aria-hidden className={className}>
        <path d="M3 29V13a2 2 0 0 1 2-2h8V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v24z" fill="currentColor" />
        <path d="M7 15h4v4H7zM7 22h4v4H7zM17 19h8v6h-8z" className="fill-paper" />
        <path d="M17 7h8v8h-8z" className="fill-mark" />
    </svg>
)
