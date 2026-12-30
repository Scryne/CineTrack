import { TmdbError } from './tmdb'

/** Hatanın kullanıcıya söylenecek hali: ne oldu, ne yapmalı. Ham ileti gösterilmez. */
export function describeError(error: unknown): { title: string; body: string } {
    if (error instanceof TmdbError) {
        switch (error.kind) {
            case 'notfound':
                return { title: 'Bu kayıt bulunamadı', body: 'TMDB’den kaldırılmış ya da bağlantı yanlış olabilir.' }
            case 'offline':
                return { title: 'Bağlantı kurulamadı', body: 'İnternetini denetleyip yeniden dene. Arşivin bu tarayıcıda duruyor.' }
            case 'busy':
                return { title: 'Çok hızlı gittik', body: 'Kısa sürede çok istek gitti. Bir dakika sonra yeniden dene.' }
            case 'server':
                return { title: 'Film verisi şu an gelmiyor', body: 'TMDB yanıt vermiyor. Biraz sonra yeniden dene; arşivin etkilenmedi.' }
        }
    }
    return { title: 'Bir şeyler ters gitti', body: 'Sayfayı yeniden yükle. Sürerse Profil’den yedeğini indir.' }
}

/** Supabase kimlik hatalarının Türkçesi. */
export function describeAuthError(error: unknown): string {
    const { code, message = '', status } = (error ?? {}) as { code?: string; message?: string; status?: number }
    if (code === 'invalid_credentials' || /invalid login/i.test(message)) return 'E-posta ya da şifre yanlış.'
    if (code === 'user_already_exists' || /already registered/i.test(message)) return 'Bu e-postayla bir hesap var. Giriş yapmayı dene.'
    if (code === 'email_not_confirmed' || /not confirmed/i.test(message)) return 'Önce e-postana gelen bağlantıyla hesabını onayla.'
    if (code === 'weak_password' || /password should/i.test(message)) return 'Şifre çok kısa ya da kolay. En az 6 karakter kullan.'
    if (status === 429 || /rate limit/i.test(message)) return 'Çok sık denendi. Birkaç dakika sonra yeniden dene.'
    if (/fetch|network/i.test(message)) return 'Sunucuya ulaşılamadı. İnternetini denetleyip yeniden dene.'
    return 'İşlem tamamlanamadı. Biraz sonra yeniden dene.'
}
