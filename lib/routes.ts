/** Supabase modunda oturum isteyen rotalar (yerel modda hepsi açık). */
const PROTECTED = ['/koleksiyon', '/dizilerim', '/gecmis', '/profil', '/oneriler', '/izle']

export const isProtectedPath = (path: string) => PROTECTED.some((p) => path === p || path.startsWith(`${p}/`))
