/**
 * Tarih yardımcıları. TMDB tarihleri saatsizdir ("2026-12-30"); `new Date("2026-12-30")` bunu UTC gece
 * yarısı sayar ve batıdaki saat dilimlerinde bir gün geri kayar. Burada hepsi yerel gün olarak okunur.
 */
const DAY_MS = 24 * 60 * 60 * 1000

/** "YYYY-MM-DD" → yerel gün başlangıcı. Geçersizse null. */
export function parseDay(value: string | null | undefined): Date | null {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? '')
    if (!m) return null
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
    const date = new Date(y, mo - 1, d)
    return date.getMonth() === mo - 1 && date.getDate() === d ? date : null
}

/**
 * "Tarihi bilmiyorum" işareti. Sütun boş bırakılamaz: yerel depo ve veritabanı boşu "şimdi" ile doldurur. Eski sürüm
 * de bu değeri tarih olarak okuyabildiği için yedekler iki yönde açılır.
 */
export const UNKNOWN_DATE = new Date(0).toISOString()
export const isKnownDate = (iso: string | null | undefined): iso is string =>
    typeof iso === 'string' && new Date(iso).getTime() > 24 * 60 * 60 * 1000

/** Yerel günün anahtarı: "YYYY-MM-DD". */
export function dayKey(date: Date): string {
    const p = (n: number) => String(n).padStart(2, '0')
    return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`
}

/** ISO zaman damgasının yerel gün anahtarı. */
export function dayKeyOf(iso: string): string | null {
    const date = new Date(iso)
    return Number.isNaN(date.getTime()) ? null : dayKey(date)
}

export function startOfDay(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

/** Yayın gününün öğlesi: saat dilimi değişse de gün kaymaz. */
export function noonOf(day: string | null | undefined): string {
    const d = parseDay(day)
    return d ? new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12).toISOString() : UNKNOWN_DATE
}

/** Takvim günü ekler (yaz saati geçişinde de tam gün). */
export function addDays(date: Date, days: number): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

/** Haftanın pazartesisi. */
export function startOfWeek(date: Date): Date {
    return addDays(date, -((date.getDay() + 6) % 7))
}

/** Bugünden kaç gün sonra (geçmiş eksi). */
export function daysFromToday(date: Date, today = new Date()): number {
    return Math.round((startOfDay(date).getTime() - startOfDay(today).getTime()) / DAY_MS)
}

/** Ay ızgarası: pazartesiyle başlayan tam haftalar. */
export function monthGrid(year: number, month: number): Date[] {
    const start = startOfWeek(new Date(year, month, 1))
    const last = new Date(year, month + 1, 0)
    const out: Date[] = []
    for (let d = start; d <= last || out.length % 7 !== 0; d = addDays(d, 1)) out.push(d)
    return out
}

/** Yayınlanmış mı? Tarihi bilinmeyen yayınlanmamış sayılır. */
export function hasAired(airDate: string | null | undefined, today = new Date()): boolean {
    const d = parseDay(airDate)
    return d !== null && d <= startOfDay(today)
}

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('tr-TR', o)
const LONG = fmt({ day: 'numeric', month: 'long', year: 'numeric' })
const SHORT = fmt({ day: 'numeric', month: 'long' })
const WEEKDAY = fmt({ weekday: 'long' })
const FULL = fmt({ day: 'numeric', month: 'long', weekday: 'long' })
const MONTH = fmt({ month: 'long', year: 'numeric' })

export const formatWeekday = (d: Date) => WEEKDAY.format(d)
export const formatFull = (d: Date) => FULL.format(d)
export const formatMonth = (d: Date) => MONTH.format(d)

/** "30 Aralık 2026"; ISO zaman ya da gün metni alır. */
export function formatDate(value: string | null | undefined): string | null {
    if (!value) return null
    const d = value.length <= 10 ? parseDay(value) : new Date(value)
    return d && !Number.isNaN(d.getTime()) ? LONG.format(d) : null
}

/** "bugün", "yarın", "3 gün sonra", "12 Ocak" */
export function relativeDay(date: Date, today = new Date()): string {
    const n = daysFromToday(date, today)
    if (n === 0) return 'bugün'
    if (n === 1) return 'yarın'
    if (n === -1) return 'dün'
    if (n > 1 && n < 7) return `${n} gün sonra`
    if (n < -1 && n > -7) return `${-n} gün önce`
    return date.getFullYear() === today.getFullYear() ? SHORT.format(date) : LONG.format(date)
}

/** Çıkış cümlesi: yakınsa "yarın çıkıyor, 2 Ocak 2027", uzaksa "21 Şubat 2027 çıkıyor"; aynı tarih iki kez yazılmaz. */
export function releaseText(date: Date, today = new Date()): string {
    const n = daysFromToday(date, today)
    return n >= 0 && n < 7 ? `${relativeDay(date, today)} çıkıyor, ${LONG.format(date)}` : `${LONG.format(date)} çıkıyor`
}

export const yearOf = (date: string | null | undefined): string | null => /^\d{4}/.exec(date ?? '')?.[0] ?? null

/** Doğum gününe göre tamamlanmış yaş. */
export function ageAt(birthday: string | null, until: Date): number | null {
    const b = parseDay(birthday)
    if (!b) return null
    const before =
        until.getMonth() < b.getMonth() || (until.getMonth() === b.getMonth() && until.getDate() < b.getDate())
    return until.getFullYear() - b.getFullYear() - (before ? 1 : 0)
}

/** 135 → "2 sa 15 dk" */
export function formatMinutes(minutes: number | null | undefined): string | null {
    if (!minutes || minutes <= 0) return null
    const total = Math.round(minutes)
    const h = Math.floor(total / 60)
    const m = total % 60
    if (h >= 100) return `${h.toLocaleString('tr-TR')} sa`
    return [h ? `${h} sa` : '', m ? `${m} dk` : ''].filter(Boolean).join(' ')
}

export type HistoryGroup = 'Bugün' | 'Dün' | 'Bu hafta' | 'Daha önce'

export function historyGroup(iso: string, today = new Date()): HistoryGroup {
    const n = daysFromToday(new Date(iso), today)
    if (n >= 0) return 'Bugün'
    if (n === -1) return 'Dün'
    return n > -7 ? 'Bu hafta' : 'Daha önce'
}
