/** Marka: bir kare ve üstünden taşan kırmızı kalem işareti. */
export const Logo = ({ className = 'size-7' }: { className?: string }) => (
    <svg viewBox="0 0 32 32" aria-hidden className={className}>
        <rect x="3" y="7" width="22" height="20" rx="3" fill="none" stroke="currentColor" strokeWidth="2.75" />
        <path d="M9 17.500c2 1.500 3.500 3.500 4.700 6C16.300 15.500 21.500 8.500 29 4" fill="none" className="stroke-mark" strokeWidth="3.750" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
)
