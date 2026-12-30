import { LOCAL_USER } from './localClient'

/**
 * Yedek dosyası: yerel deponun kendisi (tablo → satırlar). Eski sürümlerin indirdiği dosyalar da bu biçimdedir.
 * Geri yüklemeden önce her satır denetlenir; tanınmayan satır atlanır ve sayısı kullanıcıya söylenir.
 */
type Row = Record<string, unknown>
export type Tables = Record<string, Row[]>

export const MAX_BACKUP_BYTES = 10 * 1024 * 1024

const isId = (v: unknown) => (typeof v === 'string' || typeof v === 'number') && /^\d{1,10}$/.test(String(v))
const isType = (v: unknown) => v === 'film' || v === 'dizi'
const isText = (v: unknown) => typeof v === 'string' && v.length > 0
const isCount = (v: unknown) => typeof v === 'number' && Number.isInteger(v) && v >= 0
const optionalDate = (v: unknown) => v == null || (typeof v === 'string' && !Number.isNaN(Date.parse(v)))

const media = (r: Row) => isId(r.tmdb_id) && isType(r.type)

const RULES: Record<string, { valid: (r: Row) => boolean; key: string[]; date?: string }> = {
    watchlist: { valid: (r) => media(r) && isText(r.title), key: ['tmdb_id', 'type'], date: 'added_at' },
    watched: { valid: (r) => media(r) && isText(r.title), key: ['tmdb_id', 'type'], date: 'watched_at' },
    episodes: {
        valid: (r) => isId(r.series_id) && isCount(r.season_number) && isCount(r.episode_number),
        key: ['series_id', 'season_number', 'episode_number'],
        date: 'watched_at',
    },
    ratings: {
        valid: (r) => media(r) && typeof r.rating === 'number' && r.rating >= 1 && r.rating <= 10,
        key: ['tmdb_id', 'type'],
        date: 'rated_at',
    },
    watch_progress: { valid: (r) => media(r) && isText(r.title), key: ['tmdb_id', 'type'], date: 'updated_at' },
    tags: { valid: (r) => media(r) && isText(r.tag), key: ['tmdb_id', 'type', 'tag'], date: 'created_at' },
    custom_lists: { valid: (r) => isText(r.id) && isText(r.name), key: ['id'], date: 'created_at' },
    custom_list_items: {
        valid: (r) => isText(r.list_id) && media(r),
        key: ['list_id', 'tmdb_id', 'type'],
        date: 'added_at',
    },
    profiles: { valid: (r) => isText(r.id), key: ['id'] },
}

export type BackupResult =
    | { ok: true; tables: Tables; counts: Record<string, number>; skipped: number }
    | { ok: false; reason: string }

const keyOf = (table: string, row: Row) => RULES[table].key.map((k) => String(row[k])).join('|')

export function parseBackup(text: string): BackupResult {
    let data: unknown
    try {
        data = JSON.parse(text.replace(/^\uFEFF/, ''))
    } catch {
        return { ok: false, reason: 'Dosya okunamadı: geçerli bir JSON değil. Yarım inmiş ya da başka bir dosya olabilir.' }
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
        return { ok: false, reason: 'Bu dosya bir CineTrack yedeği değil.' }
    }
    const source = data as Record<string, unknown>
    if (!Object.keys(RULES).some((t) => Array.isArray(source[t]))) {
        return { ok: false, reason: 'Bu dosya bir CineTrack yedeği değil: içinde liste, izlenen ya da puan yok.' }
    }

    const tables: Tables = {}
    const counts: Record<string, number> = {}
    let skipped = 0
    for (const [table, rule] of Object.entries(RULES)) {
        const rows = source[table]
        if (rows === undefined) continue
        if (!Array.isArray(rows)) {
            skipped++
            continue
        }
        const seen = new Map<string, Row>()
        for (const row of rows as unknown[]) {
            if (!row || typeof row !== 'object' || Array.isArray(row) || !rule.valid(row as Row)) {
                skipped++
                continue
            }
            const clean: Row = { ...(row as Row) }
            if (table === 'profiles') clean.id = LOCAL_USER.id
            else clean.user_id = LOCAL_USER.id
            if (rule.date && !optionalDate(clean[rule.date])) delete clean[rule.date]
            seen.set(keyOf(table, clean), clean)
        }
        tables[table] = [...seen.values()]
        counts[table] = tables[table].length
    }
    // Listesi olmayan liste öğesi görünmez; taşınmaz.
    if (tables.custom_list_items) {
        const lists = new Set((tables.custom_lists ?? []).map((l) => l.id))
        const kept = tables.custom_list_items.filter((i) => lists.has(i.list_id))
        skipped += tables.custom_list_items.length - kept.length
        tables.custom_list_items = kept
        counts.custom_list_items = kept.length
    }
    if (Object.values(counts).every((n) => n === 0)) {
        return { ok: false, reason: 'Yedekte geri yüklenecek kayıt yok.' }
    }
    return { ok: true, tables, counts, skipped }
}

/** Yedeği var olanla birleştirir: çakışan kayıtta yedekteki geçerlidir, geri kalan her şey korunur. */
export function mergeTables(current: Tables, incoming: Tables): Tables {
    const out: Tables = { ...current }
    for (const [table, rows] of Object.entries(incoming)) {
        const merged = new Map((current[table] ?? []).map((r) => [keyOf(table, r), r]))
        for (const row of rows) {
            const key = keyOf(table, row)
            merged.set(key, { ...merged.get(key), ...row })
        }
        out[table] = [...merged.values()]
    }
    return out
}
