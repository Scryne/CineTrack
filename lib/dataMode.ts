/**
 * Veri modu: `local` (bu tarayıcıda, hesapsız; varsayılan) ya da `supabase` (hesap + bulut eşitleme).
 *
 * Supabase yalnız `NEXT_PUBLIC_DATA_MODE=supabase` ile seçilir. Anahtarların ortamda durması yetmez: kapanmış bir
 * projenin anahtarları canlı siteyi açılamayan bir girişe kilitliyordu (2026-12-30).
 */
export type DataMode = 'local' | 'supabase'

export const resolveMode = (explicit: string | undefined): DataMode => (explicit === 'supabase' ? 'supabase' : 'local')

export const DATA_MODE: DataMode = resolveMode(process.env.NEXT_PUBLIC_DATA_MODE)
export const isLocalMode = DATA_MODE === 'local'
