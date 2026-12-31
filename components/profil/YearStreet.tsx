import { cn } from '@/lib/utils'

export const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']

/** Yılın on iki ayı on iki bina: boyu o ay izlenen film ve bölüm sayısıdır. Gelmemiş ay boş arsadır. */
export function YearStreet({ months, best, current, className }: { months: number[]; best: number; current: number; className?: string }) {
    const max = Math.max(...months, 1)
    return (
        <ol aria-label="Aylara göre izlenen film ve bölüm sayısı" className={cn('yil-sokak', className)}>
            {months.map((c, i) => (
                <li key={i} aria-label={i > current ? `${MONTHS[i]}: henüz gelmedi` : `${MONTHS[i]}: ${c}`}>
                    <span aria-hidden className={cn('text-sm font-semibold tabular-nums', i !== best && 'text-ink-soft')}>{i > current ? '' : c.toLocaleString('tr-TR')}</span>
                    <span aria-hidden className={cn('ay-bina', i === best && c > 0 && 'ay-en')} style={{ height: `${(c / max) * 100}%` }} />
                    <span aria-hidden className="ay-ad">{MONTHS[i].slice(0, 3)}</span>
                </li>
            ))}
        </ol>
    )
}
