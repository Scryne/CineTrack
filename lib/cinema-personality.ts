export interface CinemaPersonalityStats {
    films: number
    series: number
    episodes: number
    averageRating: number | null
    topGenre: string | null
}

export interface CinemaPersonality {
    label: string
    description: string
}

const BY_GENRE: [string[], CinemaPersonality][] = [
    [['Aksiyon', 'Macera', 'Aksiyon ve macera'], { label: 'Aksiyon Tutkunu', description: 'Temposu düşmeyen hikâyeleri seçiyorsun.' }],
    [['Korku', 'Gerilim'], { label: 'Karanlık Ruh', description: 'Gerilim ve korku senin alanın.' }],
    [['Komedi'], { label: 'Gülme Uzmanı', description: 'Arşivinde en çok komedi var.' }],
    [['Dram'], { label: 'Duygusal Sinefil', description: 'Derin hikâyelere dönüp duruyorsun.' }],
    [['Bilim kurgu', 'Fantastik', 'Bilim kurgu ve fantastik'], { label: 'Hayal Gezgini', description: 'Başka dünyalarda geçen hikâyeleri seviyorsun.' }],
    [['Belgesel'], { label: 'Bilgi Avcısı', description: 'İzlerken öğrenmeyi seviyorsun.' }],
]

/** İzleme alışkanlığından bir sinema kişiliği. Sıra önemlidir: en ayırt edici özellik önce sınanır. */
export function getCinemaPersonality(s: CinemaPersonalityStats): CinemaPersonality {
    const total = s.films + s.series
    if (total === 0) return { label: 'Yeni Başlayan', description: 'İlk filmini işaretle, kişiliğin belirmeye başlasın.' }
    if (s.series > s.films * 2 && s.episodes > 50) {
        return { label: 'Dizi Bağımlısı', description: `${s.episodes} bölüm izledin; filmler arkada kaldı.` }
    }
    // Puan verilmemişse ortalama yoktur; 0 sayılıp "her şeye düşük puan veriyor" denmez.
    if (s.averageRating !== null && s.averageRating >= 8) {
        return { label: 'Kalite Avcısı', description: 'Puan ortalaman yüksek; neyi izleyeceğini iyi seçiyorsun.' }
    }
    if (s.averageRating !== null && s.averageRating <= 4 && total > 10) {
        return { label: 'Cesur Kaşif', description: 'İyi kötü demeden deniyorsun.' }
    }
    const match = BY_GENRE.find(([names]) => s.topGenre !== null && names.includes(s.topGenre))
    if (match) return match[1]
    if (total > 50) return { label: 'Sinema Gurusu', description: `Arşivinde ${total} yapım var.` }
    if (s.films > s.series) return { label: 'Film Sever', description: 'Tek oturumluk hikâyeleri tercih ediyorsun.' }
    return { label: 'Meraklı İzleyici', description: 'Filmle dizi arasında dengeli bir arşivin var.' }
}
