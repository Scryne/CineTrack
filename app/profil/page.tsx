'use client'
import Link from 'next/link'
import { useMemo, useState, type FormEvent } from 'react'
import { CalendarRange, LogOut, Pencil, Share2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { saveProfile } from '@/lib/actions'
import { getUserProfile } from '@/lib/db'
import { getCinemaPersonality } from '@/lib/cinema-personality'
import { isLocalMode } from '@/lib/dataMode'
import { mediaHref } from '@/lib/cards'
import { mediaKey, type Library } from '@/lib/library'
import { computeStats, inYear, monthlyCounts, reviewYear, type WatchStats } from '@/lib/stats'
import { createClient } from '@/lib/supabase'
import { useAsync } from '@/hooks/useAsync'
import { useLibrary } from '@/hooks/useLibrary'
import { useMediaInfo } from '@/hooks/useStats'
import { cn } from '@/lib/utils'
import { Poster } from '@/components/media/Poster'
import { formatScore } from '@/components/media/Marks'
import { AVATARS, avatarOf } from '@/components/profil/avatars'
import { CorruptNotice } from '@/components/profil/CorruptNotice'
import { InstallButton } from '@/components/profil/InstallButton'
import { LocalData } from '@/components/profil/LocalData'
import { ShareCard } from '@/components/profil/ShareCard'
import { YearReview } from '@/components/profil/YearReview'
import { MONTHS, YearStreet } from '@/components/profil/YearStreet'
import { Horizon } from '@/components/city/Horizon'
import { planBuilding } from '@/lib/city'
import { CARD_BUILDING } from '@/lib/shareCard'
import { useTracked, type TrackedSeries } from '@/hooks/useTracked'
import { ReminderSettings } from '@/components/takvim/ReminderSettings'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { ErrorState, PageLoading } from '@/components/ui/Feedback'
import { notifyError } from '@/components/ui/notify'
import { Row, RowItem } from '@/components/ui/Row'

const n = (v: number) => v.toLocaleString('tr-TR')

export default function ProfilePage() {
    const { data: lib, error, reload } = useLibrary()
    const { info, loading } = useMediaInfo(lib)
    if (error) return <div className="page flex flex-col gap-6 py-10"><ErrorState error={error} onRetry={reload} /><CorruptNotice /></div>
    if (!lib) return <PageLoading label="Profil yükleniyor" />
    const empty = { films: new Map(), series: new Map() }
    return <Profile lib={lib} info={info ?? empty} loading={loading} />
}

function Profile({ lib, info, loading }: { lib: Library; info: NonNullable<ReturnType<typeof useMediaInfo>['info']>; loading: boolean }) {
    const profile = useAsync('profil', getUserProfile)
    const [local, setLocal] = useState<{ username?: string; avatar?: string }>({})
    const [open, setOpen] = useState<'edit' | 'share' | 'year' | null>(null)
    const name = (local.username ?? profile.data?.username ?? '').trim()
    const avatar = local.avatar ?? profile.data?.avatar ?? 'User'
    const Avatar = avatarOf(avatar).icon

    const stats = useMemo(() => computeStats(lib.watched, lib.episodes, info.films, info.series), [lib, info])
    const average = lib.ratings.length ? lib.ratings.reduce((s, r) => s + r.rating, 0) / lib.ratings.length : null
    const personality = getCinemaPersonality({ ...stats, averageRating: average, topGenre: stats.genres[0]?.name ?? null })
    const hours = Math.round(stats.minutes / 60)
    const { series } = useTracked(lib)
    const city = useMemo(() => cityOf(series), [series])
    const nothing = lib.watched.length === 0 && lib.episodes.length === 0
    const card = useMemo(
        () => ({
            heading: name || 'Sinema arşivim',
            subheading: personality.label,
            stats: [
                { value: n(stats.films), label: 'film' },
                { value: n(stats.series), label: 'dizi' },
                { value: n(hours), label: 'saat' },
                { value: average ? formatScore(average) : '–', label: 'puan ortalamam' },
            ],
            footer: stats.genres.slice(0, 3).map((g) => g.name).join(', ') || 'Film ve dizi arşivim',
            posters: lib.watched.flatMap((w) => w.posterPath ?? []).slice(0, 4),
            city,
            films: stats.films,
        }),
        [city, name, personality.label, stats, hours, average, lib.watched]
    )

    return (
        <div className="page">
            <Horizon>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-5">
                <span className="flex size-20 shrink-0 items-center justify-center rounded-panel bg-sheet text-ink shadow-window max-sm:size-16"><Avatar size={36} aria-label={avatarOf(avatar).label} /></span>
                <div className="min-w-0 flex-1">
                    <h1 className="display truncate">{name || 'İsimsiz izleyici'}</h1>
                    <p className="mt-1"><span className="font-bold">{personality.label}.</span> {personality.description}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Button icon={Pencil} onClick={() => setOpen('edit')}>Düzenle</Button>
                    <Button icon={Share2} disabled={nothing || loading} onClick={() => setOpen('share')}>Paylaşım kartı</Button>
                    <Button icon={CalendarRange} disabled={nothing || loading} onClick={() => setOpen('year')}>Yıl özeti</Button>
                    <InstallButton />
                </div>
                {nothing && <p className="w-full text-sm">Paylaşım kartı ve yıl özeti, ilk filmini ya da bölümünü işaretleyince açılır.</p>}
            </div>
            </Horizon>
            <CorruptNotice className="mb-8" />
            <div className="flex flex-col gap-14">
                <Numbers stats={stats} hours={hours} average={average} ratings={lib.ratings.length} loading={loading} />
                <ThisYear lib={lib} />
                <div className="grid gap-6 lg:grid-cols-2">
                    <Genres stats={stats} />
                    <section aria-labelledby="hatirlatici" className="rounded-panel bg-sheet p-5 shadow-print sm:p-6">
                        <h2 id="hatirlatici" className="mb-4 text-title">Hatırlatıcı</h2>
                        <ReminderSettings />
                    </section>
                </div>
                {lib.watched.length > 0 && (
                    <Row title="Son izlediklerin" href="/koleksiyon?sekme=izlenen">
                        {lib.watched.slice(0, 8).map((w) => (
                            <RowItem key={mediaKey(w.type, w.id)}>
                                <Link href={mediaHref(w)} className="block rounded-frame">
                                    <Poster path={w.posterPath} title={w.title} sizes="170px" />
                                    <span className="mt-2 line-clamp-2 text-[0.9375rem] font-semibold leading-snug">{w.title}</span>
                                </Link>
                            </RowItem>
                        ))}
                    </Row>
                )}
                {isLocalMode ? <LocalData /> : <SignOut />}
            </div>
            {open === 'edit' && <EditProfile name={name} avatar={avatar} onClose={() => setOpen(null)} onSaved={setLocal} />}
            {open === 'share' && <ShareCard title="Paylaşım kartı" fileName="cinetrack-kart.png" data={card} onClose={() => setOpen(null)} />}
            {open === 'year' && <YearReview city={city} lib={lib} info={info} name={name} onClose={() => setOpen(null)} />}
        </div>
    )
}

/** En çok bölümü izlenen diziler önde: kartın sokağı onlardan kurulur. */
const cityOf = (series: TrackedSeries[]) =>
    [...series]
        .filter((s) => s.progress.watched > 0)
        .sort((a, b) => b.progress.watched - a.progress.watched)
        .map((s) => planBuilding(s.id, s.progress.seasons, CARD_BUILDING))

function ThisYear({ lib }: { lib: Library }) {
    const now = new Date()
    const year = reviewYear(lib.watched, lib.episodes, now)
    const y = inYear(lib.watched, lib.episodes, year)
    const months = monthlyCounts(y.watched, y.episodes)
    const total = months.reduce((a, b) => a + b, 0)
    if (!total) return null
    const best = months.indexOf(Math.max(...months))
    return (
        <section aria-labelledby="bu-yil">
            <h2 id="bu-yil" className="text-title">{year}, ay ay</h2>
            <p className="mt-1 text-ink-soft">En yoğun ayın {MONTHS[best]}: {n(months[best])} film ve bölüm.</p>
            <YearStreet months={months} best={best} current={year === now.getFullYear() ? now.getMonth() : 11} className="mt-5" />
        </section>
    )
}

function Numbers({ stats, hours, average, ratings, loading }: { stats: WatchStats; hours: number; average: number | null; ratings: number; loading: boolean }) {
    const rows: [string, string, string?][] = [
        [n(stats.films), 'film'],
        [n(stats.series), 'dizi', `${n(stats.episodes)} bölüm`],
        [loading ? '…' : n(hours), 'saat', stats.estimated && hours > 0 ? 'yaklaşık' : undefined],
        [average ? formatScore(average) : '–', 'puan ortalaması', ratings ? `${n(ratings)} puan` : 'henüz puan yok'],
    ]
    return (
        <dl className="grid grid-cols-2 gap-x-6 gap-y-7 sm:grid-cols-4">
            {rows.map(([value, label, note]) => (
                <div key={label} className="flex flex-col">
                    <dt className="order-2 mt-1 text-ink-soft">{label}</dt>
                    <dd className="order-1 text-4xl font-semibold tabular-nums sm:text-6xl">{value}</dd>
                    <dd className="edge order-3 min-h-[1.35em]">{note}</dd>
                </div>
            ))}
        </dl>
    )
}

function Genres({ stats }: { stats: WatchStats }) {
    const top = stats.genres.slice(0, 6)
    const max = top[0]?.count ?? 1
    return (
        <section aria-labelledby="turler" className="rounded-panel bg-sheet p-5 shadow-print sm:p-6">
            <h2 id="turler" className="text-title">En çok izlediğin türler</h2>
            {top.length ? (
                <ol className="mt-4 flex flex-col gap-3">
                    {top.map((g) => (
                        <li key={g.name} className="grid grid-cols-[8.5rem_minmax(0,1fr)_2rem] items-center gap-3">
                            <span className="truncate font-medium">{g.name}</span>
                            <span aria-hidden className="tur-cubuk"><span style={{ width: `${(g.count / max) * 100}%` }} /></span>
                            <span className="text-right font-semibold tabular-nums">{g.count}</span>
                        </li>
                    ))}
                </ol>
            ) : (
                <p className="mt-3 text-ink-soft">Birkaç yapım işaretlediğinde türlerin burada sıralanır.</p>
            )}
        </section>
    )
}

function EditProfile({ name, avatar, onClose, onSaved }: { name: string; avatar: string; onClose: () => void; onSaved: (p: { username: string; avatar: string }) => void }) {
    const [username, setUsername] = useState(name)
    const [picked, setPicked] = useState(avatar)
    const [busy, setBusy] = useState(false)
    const save = async (e: FormEvent) => {
        e.preventDefault()
        setBusy(true)
        const next = { username: username.trim(), avatar: picked }
        const ok = await saveProfile(next)
        setBusy(false)
        if (!ok) return
        onSaved(next)
        onClose()
    }
    return (
        <Dialog title="Profili düzenle" onClose={onClose} footer={<Button variant="primary" type="submit" form="profil-form" busy={busy}>Kaydet</Button>}>
            <form id="profil-form" onSubmit={save} className="flex flex-col gap-5">
                <label className="block">
                    <span className="mb-1.5 block font-semibold">Ad</span>
                    <input className="field" value={username} maxLength={40} autoComplete="nickname" onChange={(e) => setUsername(e.target.value)} />
                </label>
                <fieldset>
                    <legend className="mb-1.5 font-semibold">Simge</legend>
                    <div className="grid grid-cols-5 gap-2">
                        {Object.entries(AVATARS).map(([key, { icon: Icon, label }]) => (
                            <button key={key} type="button" aria-label={label} title={label} aria-pressed={picked === key} onClick={() => setPicked(key)} className={cn('flex aspect-square items-center justify-center rounded-control border transition-colors', picked === key ? 'border-ink bg-ink text-sheet' : 'border-line hover:border-ink-mute')}>
                                <Icon size={22} aria-hidden />
                            </button>
                        ))}
                    </div>
                </fieldset>
            </form>
        </Dialog>
    )
}

function SignOut() {
    const router = useRouter()
    const [busy, setBusy] = useState(false)
    return (
        <section aria-labelledby="hesap">
            <h2 id="hesap" className="text-title">Hesap</h2>
            <p className="mt-2 text-ink-soft">Çıkış yaptığında hesabındaki hiçbir veri silinmez.</p>
            <Button
                icon={LogOut}
                busy={busy}
                className="mt-4"
                onClick={async () => {
                    setBusy(true)
                    const { error } = await createClient().auth.signOut()
                    setBusy(false)
                    if (error) notifyError('Çıkış yapılamadı. Yeniden dene.')
                    else router.replace('/auth')
                }}
            >
                Çıkış yap
            </Button>
        </section>
    )
}
