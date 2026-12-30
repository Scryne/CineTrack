import { BookOpen, Clapperboard, Coffee, Crown, Film, Flame, Gamepad2, Globe, Heart, Music, Shield, Star, Tv2, User, Zap, type LucideIcon } from 'lucide-react'

/** Adlar depoda saklanır; değiştirilirse eski profillerin simgesi kaybolur. */
export const AVATARS: Record<string, { icon: LucideIcon; label: string }> = {
    User: { icon: User, label: 'Kişi' },
    Film: { icon: Film, label: 'Film şeridi' },
    Tv2: { icon: Tv2, label: 'Televizyon' },
    Clapperboard: { icon: Clapperboard, label: 'Klaket' },
    Star: { icon: Star, label: 'Yıldız' },
    Heart: { icon: Heart, label: 'Kalp' },
    Flame: { icon: Flame, label: 'Alev' },
    Zap: { icon: Zap, label: 'Şimşek' },
    Crown: { icon: Crown, label: 'Taç' },
    Globe: { icon: Globe, label: 'Dünya' },
    Music: { icon: Music, label: 'Müzik' },
    Gamepad2: { icon: Gamepad2, label: 'Oyun kolu' },
    BookOpen: { icon: BookOpen, label: 'Kitap' },
    Coffee: { icon: Coffee, label: 'Kahve' },
    Shield: { icon: Shield, label: 'Kalkan' },
}
export const avatarOf = (name?: string) => AVATARS[name && Object.hasOwn(AVATARS, name) ? name : 'User']
