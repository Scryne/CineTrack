import Link from 'next/link'
import type { ComponentProps, ReactNode } from 'react'
import { Loader2, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

type Variant = 'primary' | 'secondary' | 'quiet' | 'marked'
type Size = 'md' | 'sm'

const VARIANTS: Record<Variant, string> = {
    primary: 'bg-mark text-on-mark hover:brightness-110',
    secondary: 'bg-well text-ink hover:bg-line',
    quiet: 'text-ink-soft hover:bg-well hover:text-ink',
    marked: 'bg-sheet text-mark ring-1 ring-inset ring-mark hover:bg-line',
}
const SIZES: Record<Size, string> = { md: 'h-11 px-4 text-[0.9375rem]', sm: 'h-11 px-3.5 text-[0.9375rem]' }

export const buttonClass = (variant: Variant = 'secondary', size: Size = 'md', className?: string) =>
    cn(
        'inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-control font-semibold transition-[background-color,filter,transform] duration-150 ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 aria-disabled:cursor-default aria-disabled:opacity-60',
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
    onClick,
    ...rest
}: Base & { busy?: boolean } & Omit<ComponentProps<'button'>, 'children'>) {
    return (
        // Sürerken `disabled` verilmez: tarayıcı odağı düşürür, klavye kullanan yerini kaybeder.
        <button type={type} disabled={disabled && !busy} aria-disabled={busy || undefined} aria-busy={busy || undefined} onClick={busy ? (e) => e.preventDefault() : onClick} className={buttonClass(variant, size, className)} {...rest}>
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
                'inline-flex size-11 shrink-0 items-center justify-center rounded-control transition-[background-color,color,transform] duration-150 hover:bg-well active:scale-95 disabled:pointer-events-none disabled:opacity-50',
                active ? 'text-mark' : 'text-ink-mute hover:text-ink',
                className
            )}
            {...rest}
        >
            <Icon size={size} aria-hidden fill={fill && active ? 'currentColor' : 'none'} strokeWidth={active ? 2.75 : 2} />
        </button>
    )
}
