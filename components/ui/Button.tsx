import Link from 'next/link'
import type { ComponentProps, ReactNode } from 'react'
import { Loader2, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

type Variant = 'primary' | 'secondary' | 'quiet' | 'marked'
type Size = 'md' | 'sm'

const VARIANTS: Record<Variant, string> = {
    primary: 'bg-ink text-sheet hover:bg-ink/85',
    secondary: 'border border-line bg-sheet text-ink hover:border-ink-mute',
    quiet: 'text-ink-soft hover:bg-well hover:text-ink',
    marked: 'border border-mark/60 bg-sheet text-mark hover:border-mark',
}
const SIZES: Record<Size, string> = { md: 'h-11 px-4 text-[0.9375rem]', sm: 'h-10 px-3 text-sm' }

export const buttonClass = (variant: Variant = 'secondary', size: Size = 'md', className?: string) =>
    cn(
        'inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-control font-semibold transition-[background-color,border-color,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50',
        VARIANTS[variant],
        SIZES[size],
        className
    )

type Base = { variant?: Variant; size?: Size; icon?: LucideIcon; children: ReactNode; className?: string }

export function Button({
    variant,
    size,
    icon: Icon,
    busy = false,
    className,
    children,
    type = 'button',
    disabled,
    ...rest
}: Base & { busy?: boolean } & Omit<ComponentProps<'button'>, 'children'>) {
    return (
        <button type={type} disabled={disabled || busy} aria-busy={busy || undefined} className={buttonClass(variant, size, className)} {...rest}>
            {busy ? <Loader2 size={18} aria-hidden className="animate-spin" /> : Icon && <Icon size={18} aria-hidden />}
            {children}
        </button>
    )
}

export function ButtonLink({
    variant,
    size,
    icon: Icon,
    className,
    children,
    ...rest
}: Base & Omit<ComponentProps<typeof Link>, 'children'>) {
    return (
        <Link className={buttonClass(variant, size, className)} {...rest}>
            {Icon && <Icon size={18} aria-hidden />}
            {children}
        </Link>
    )
}

export function IconButton({
    label,
    icon: Icon,
    active = false,
    fill = false,
    className,
    size = 18,
    ...rest
}: { label: string; icon: LucideIcon; active?: boolean; fill?: boolean; size?: number } & Omit<ComponentProps<'button'>, 'children'>) {
    return (
        <button
            type="button"
            aria-label={label}
            title={label}
            className={cn(
                'inline-flex size-10 shrink-0 items-center justify-center rounded-control transition-[background-color,color,transform] duration-150 hover:bg-well active:scale-95 disabled:pointer-events-none disabled:opacity-50',
                active ? 'text-mark' : 'text-ink-mute hover:text-ink',
                className
            )}
            {...rest}
        >
            <Icon size={size} aria-hidden fill={fill && active ? 'currentColor' : 'none'} strokeWidth={active ? 2.75 : 2} />
        </button>
    )
}
