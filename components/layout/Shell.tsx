'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { ArrowUp, Bookmark, CalendarDays, Compass, History, House, Menu, Moon, Search, Sparkles, Sun, Tv, UserRound, type LucideIcon } from 'lucide-react'
import { waitingCount } from '@/lib/library'
import { useLibrary } from '@/hooks/useLibrary'
import { cn } from '@/lib/utils'
import { Dialog } from '@/components/ui/Dialog'
import { IconButton } from '@/components/ui/Button'
import { PencilLine, Segmented } from '@/components/ui/Tabs'
import { Logo } from './Logo'
import { SearchDialog } from './SearchDialog'
import { setTheme, useTheme, type Theme } from './theme'

type NavItem = { href: string; label: string; icon: LucideIcon; also?: string[] }

const NAV: NavItem[] = [
    { href: '/', label: 'Bugün', icon: House },
    { href: '/dizilerim', label: 'Dizilerim', icon: Tv },
    { href: '/takvim', label: 'Takvim', icon: CalendarDays },
    { href: '/koleksiyon', label: 'Koleksiyon', icon: Bookmark },
    { href: '/kesif', label: 'Keşfet', icon: Compass },
    { href: '/oneriler', label: 'Öneriler', icon: Sparkles },
    { href: '/gecmis', label: 'Geçmiş', icon: History },
]

const THEMES: { value: Theme; label: string }[] = [
    { value: 'light', label: 'Işık açık' },
    { value: 'dark', label: 'Işık kapalı' },
    { value: 'system', label: 'Sistem' },
]

const isTyping = (el: Element | null) =>
    el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))

export function Shell({ children }: { children: React.ReactNode }) {
    const pathname = usePathname()
    const theme = useTheme()
    const { data: lib } = useLibrary()
    const [panel, setPanel] = useState<'search' | 'menu' | null>(null)
    const [scrolled, setScrolled] = useState(false)
    const listed = lib ? waitingCount(lib) : 0
    const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href))
    const close = () => setPanel(null)

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const slash = e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !isTyping(document.activeElement)
            const palette = e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey)
            if ((slash || palette) && !document.querySelector('dialog[open]')) {
                e.preventDefault()
                setPanel('search')
            }
        }
        const onScroll = () => setScrolled(window.scrollY > 900)
        document.addEventListener('keydown', onKey)
        window.addEventListener('scroll', onScroll, { passive: true })
        return () => {
            document.removeEventListener('keydown', onKey)
            window.removeEventListener('scroll', onScroll)
        }
    }, [])

    // Giriş sayfası ve oynatıcı kendi çerçevesini kullanır.
    if (pathname.startsWith('/auth') || pathname.startsWith('/izle')) return <main id="icerik">{children}</main>

    return (
        <div className="flex min-h-dvh flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
            <a href="#icerik" className="sr-only z-50 rounded-control bg-ink px-4 py-3 font-semibold text-sheet focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
                İçeriğe geç
            </a>
            <header className="sticky top-0 z-header border-b border-line bg-paper">
                <div className="page flex h-16 items-center gap-2">
                    <Link href="/" className="condensed -ml-1 mr-2 flex min-h-11 items-center gap-2 rounded-control px-1 text-xl font-bold tracking-tight xl:mr-4">
                        <Logo /> CineTrack
                    </Link>
                    <nav aria-label="Ana menü" className="hidden h-full items-stretch gap-4 lg:flex xl:gap-5">
                        {NAV.map((n) => {
                            const active = isActive(n.href)
                            return (
                                <Link
                                    key={n.href}
                                    href={n.href}
                                    aria-current={active ? 'page' : undefined}
                                    className={cn('relative flex items-center gap-1.5 text-[0.9375rem] font-semibold transition-colors', active ? 'text-ink' : 'text-ink-soft hover:text-ink')}
                                >
                                    {n.label}
                                    {n.href === '/koleksiyon' && listed > 0 && (
                                        <span className="edge" aria-label={`listende ${listed} yapım`}>{listed}</span>
                                    )}
                                    {active && <PencilLine />}
                                </Link>
                            )
                        })}
                    </nav>
                    <div className="ml-auto flex items-center">
                        <button
                            type="button"
                            onClick={() => setPanel('search')}
                            className="mr-1 hidden h-10 items-center gap-2 rounded-control border border-line bg-sheet pl-3 pr-2 text-sm text-ink-mute transition-colors hover:border-ink-mute sm:flex xl:w-52"
                        >
                            <Search size={16} aria-hidden /> Ara
                            <kbd className="ml-auto rounded-[5px] border border-line px-1.5 font-sans text-xs">/</kbd>
                        </button>
                        <IconButton label="Ara" icon={Search} size={20} onClick={() => setPanel('search')} className="size-11 sm:hidden" />
                        <IconButton
                            label="Işığı aç ya da kapat"
                            icon={theme === 'dark' ? Sun : Moon}
                            onClick={() => {
                                const dark = theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
                                setTheme(dark ? 'light' : 'dark')
                            }}
                            className="hidden lg:inline-flex"
                        />
                        <Link
                            href="/profil"
                            aria-label="Profil"
                            title="Profil"
                            aria-current={isActive('/profil') ? 'page' : undefined}
                            className={cn('hidden size-10 items-center justify-center rounded-control hover:bg-well hover:text-ink lg:inline-flex', isActive('/profil') ? 'text-mark' : 'text-ink-mute')}
                        >
                            <UserRound size={18} aria-hidden />
                        </Link>
                        <IconButton label="Menü" icon={Menu} size={20} onClick={() => setPanel('menu')} className="-mr-2 size-11 lg:hidden" />
                    </div>
                </div>
            </header>

            <main id="icerik" tabIndex={-1} className="flex-1 outline-none">
                {children}
            </main>

            <footer className="mt-16 border-t border-line">
                <p className="page py-6 text-sm text-ink-mute">
                    Film ve dizi bilgileri TMDB’den gelir. CineTrack, TMDB tarafından onaylanmış ya da desteklenmiş değildir.
                </p>
            </footer>

            <nav aria-label="Hızlı menü" className="fixed inset-x-0 bottom-0 z-tabbar border-t border-line bg-sheet pb-[env(safe-area-inset-bottom)] lg:hidden">
                <ul className="mx-auto flex max-w-xl">
                    {NAV.slice(0, 5).map((n) => {
                        const active = isActive(n.href)
                        return (
                            <li key={n.href} className="flex-1">
                                <Link
                                    href={n.href}
                                    aria-current={active ? 'page' : undefined}
                                    className={cn('flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold -outline-offset-4', active ? 'text-mark' : 'text-ink-mute')}
                                >
                                    <n.icon size={22} aria-hidden strokeWidth={active ? 2.5 : 2} />
                                    <span className={active ? 'text-ink' : ''}>{n.label}</span>
                                </Link>
                            </li>
                        )
                    })}
                </ul>
            </nav>

            {scrolled && (
                <button
                    type="button"
                    aria-label="Yukarı çık"
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 z-20 inline-flex size-11 items-center justify-center rounded-control border border-line bg-sheet text-ink shadow-print hover:border-ink-mute lg:bottom-6 lg:right-6"
                >
                    <ArrowUp size={20} aria-hidden />
                </button>
            )}

            {panel === 'search' && <SearchDialog onClose={close} />}
            {panel === 'menu' && (
                <Dialog title="Menü" onClose={close}>
                    <ul className="-mx-2">
                        {[...NAV, { href: '/profil', label: 'Profil', icon: UserRound }].map((n) => (
                            <li key={n.href}>
                                <Link href={n.href} onClick={close} aria-current={isActive(n.href) ? 'page' : undefined} className="flex min-h-12 items-center gap-3 rounded-control px-2 font-semibold hover:bg-well">
                                    <n.icon size={20} aria-hidden className={isActive(n.href) ? 'text-mark' : 'text-ink-mute'} />
                                    {n.label}
                                    {n.href === '/koleksiyon' && listed > 0 && <span className="edge ml-auto">{listed}</span>}
                                </Link>
                            </li>
                        ))}
                    </ul>
                    <Segmented label="Tema" items={THEMES} value={theme} onChange={setTheme} className="mt-3" />
                </Dialog>
            )}
        </div>
    )
}
