'use client'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { createClient } from '@/lib/supabase'
import { describeAuthError } from '@/lib/errors'
import { getTrendingMovies } from '@/lib/tmdb'
import { useAsync } from '@/hooks/useAsync'
import { Logo } from '@/components/layout/Logo'
import { Building } from '@/components/city/Building'
import { Sky } from '@/components/city/Sky'
import { useStarterCity } from '@/hooks/useStarterCity'
import { nextWindow, planBuilding } from '@/lib/city'
import { Poster } from '@/components/media/Poster'
import { Button } from '@/components/ui/Button'

/** Yalnız Supabase modunda görünür; yerel modda proxy.ts ana sayfaya yönlendirir. */
export default function AuthPage() {
    const router = useRouter()
    const [mode, setMode] = useState<'login' | 'register'>('login')
    const [form, setForm] = useState({ username: '', email: '', password: '' })
    const [message, setMessage] = useState<{ kind: 'error' | 'info'; text: string } | null>(null)
    const [busy, setBusy] = useState<'form' | 'reset' | 'google' | null>(null)
    const { data: films } = useAsync('giris-afis', getTrendingMovies)
    const city = useStarterCity(true)
    const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value })

    const run = async (kind: NonNullable<typeof busy>, action: () => Promise<{ error: unknown }>, done: () => void) => {
        setBusy(kind)
        setMessage(null)
        try {
            const { error } = await action()
            if (error) throw error
            done()
        } catch (error) {
            setMessage({ kind: 'error', text: describeAuthError(error) })
        } finally {
            setBusy(null)
        }
    }

    const submit = (e: FormEvent) => {
        e.preventDefault()
        const { auth } = createClient()
        const { username, email, password } = form
        if (mode === 'login') return run('form', () => auth.signInWithPassword({ email, password }), () => router.push('/'))
        return run(
            'form',
            () => auth.signUp({ email, password, options: { data: { username: username.trim() || email.split('@')[0] } } }),
            () => {
                setMode('login')
                setMessage({ kind: 'info', text: 'Hesabın açıldı. E-postana onay bağlantısı geldiyse önce onu aç, sonra giriş yap.' })
            }
        )
    }
    const reset = () => {
        if (!form.email) return setMessage({ kind: 'error', text: 'Önce e-posta adresini yaz.' })
        return run(
            'reset',
            () => createClient().auth.resetPasswordForEmail(form.email, { redirectTo: `${window.location.origin}/auth/callback` }),
            () => setMessage({ kind: 'info', text: 'Bu adresle bir hesap varsa sıfırlama bağlantısı gönderildi.' })
        )
    }
    const google = () =>
        run('google', () => createClient().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${window.location.origin}/auth/callback` } }), () => {})

    return (
        <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]">
            <div className="flex items-center justify-center px-4 py-12">
                <div className="w-full max-w-sm">
                    <p className="flex items-center gap-2 text-xl font-bold"><Logo /> CineTrack</p>
                    <h1 className="display mt-8">{mode === 'login' ? 'Şehrine dön.' : 'Şehrini kur.'}</h1>
                    <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
                        {mode === 'register' && (
                            <label className="block"><span className="mb-1.5 block font-semibold">Ad</span><input className="field" value={form.username} onChange={set('username')} autoComplete="nickname" maxLength={40} required /></label>
                        )}
                        <label className="block"><span className="mb-1.5 block font-semibold">E-posta</span><input className="field" type="email" value={form.email} onChange={set('email')} autoComplete="email" required /></label>
                        <label className="block"><span className="mb-1.5 block font-semibold">Şifre</span><input className="field" type="password" value={form.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={6} required /></label>
                        {message && <p role={message.kind === 'error' ? 'alert' : 'status'} className={message.kind === 'error' ? 'text-warn' : 'text-ink-soft'}>{message.text}</p>}
                        <Button type="submit" variant="primary" busy={busy === 'form'} disabled={busy !== null}>{mode === 'login' ? 'Giriş yap' : 'Hesap aç'}</Button>
                        <Button busy={busy === 'google'} disabled={busy !== null} onClick={google}>Google ile sürdür</Button>
                    </form>
                    <div className="mt-4 flex flex-wrap justify-between gap-x-4">
                        <button type="button" className="min-h-11 font-semibold underline underline-offset-4" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setMessage(null) }}>
                            {mode === 'login' ? 'Hesap aç' : 'Hesabım var'}
                        </button>
                        {mode === 'login' && <button type="button" disabled={busy !== null} className="min-h-11 text-ink-soft underline underline-offset-4" onClick={reset}>Şifremi unuttum</button>}
                    </div>
                </div>
            </div>
            <div aria-hidden className="giris-sahne">
                <Sky />
                <div className="mx-auto grid w-full max-w-2xl grid-cols-6 gap-3 p-10">{films?.slice(0, 12).map((f) => <Poster key={f.id} path={f.poster_path} title={f.title} sizes="110px" />)}</div>
                <div className="sokak mt-auto">
                    <ul>
                        {city.map((s) => {
                            const plan = planBuilding(s.id, s.progress.seasons, 260)
                            const next = nextWindow(s.progress)
                            return <li key={s.id} className="shrink-0 pb-[4.25rem]"><Building id={s.id} plan={plan} next={next && plan.at(next.season, next.index)} /></li>
                        })}
                    </ul>
                </div>
            </div>
        </div>
    )
}
