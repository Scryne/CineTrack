import type { Metadata, Viewport } from 'next'
import { Urbanist } from 'next/font/google'
import './tema.css'
import './globals.css'
import './city.css'
import { AuthGuard } from '@/components/layout/AuthGuard'
import { ClientSetup } from '@/components/layout/ClientSetup'
import { Shell } from '@/components/layout/Shell'
import { CityDefs } from '@/components/city/Building'
import { THEME_SCRIPT } from '@/components/layout/theme'

// Yazı tipi derlemede indirilip uygulamayla sunulur.
const urbanist = Urbanist({ subsets: ['latin', 'latin-ext'], variable: '--font-urbanist', display: 'swap' })

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || (host ? `https://${host}` : 'http://localhost:3000')
const description = 'Ne izledin, sırada hangi bölüm var, ne zaman çıkıyor: film ve dizi arşivin.'

export const metadata: Metadata = {
    metadataBase: new URL(siteUrl),
    title: { default: 'CineTrack: film ve dizi arşivin', template: '%s · CineTrack' },
    description,
    applicationName: 'CineTrack',
    manifest: '/manifest.json',
    icons: {
        icon: [{ url: '/favicon.ico', sizes: '32x32' }, { url: '/icons/icon.svg', type: 'image/svg+xml' }],
        apple: '/icons/apple-touch-icon.png',
    },
    appleWebApp: { capable: true, statusBarStyle: 'default', title: 'CineTrack' },
    openGraph: { siteName: 'CineTrack', type: 'website', locale: 'tr_TR', description, images: ['/og.png'] },
    twitter: { card: 'summary_large_image' },
}

export const viewport: Viewport = {
    viewportFit: 'cover',
    themeColor: [
        { media: '(prefers-color-scheme: light)', color: '#6FC0EC' },
        { media: '(prefers-color-scheme: dark)', color: '#0E1440' },
    ],
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <html lang="tr" className={urbanist.variable} suppressHydrationWarning>
            <head>
                <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
            </head>
            <body>
                <CityDefs />
                <AuthGuard>
                    <Shell>{children}</Shell>
                </AuthGuard>
                <ClientSetup />
            </body>
        </html>
    )
}
