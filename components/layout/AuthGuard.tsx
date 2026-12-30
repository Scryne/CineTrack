'use client'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { isLocalMode } from '@/lib/dataMode'
import { isProtectedPath } from '@/lib/routes'
import { useUser } from '@/hooks/useUser'
import { PageLoading } from '@/components/ui/Feedback'

/** Supabase modunda oturum bekleyen sayfalar. Asıl denetim proxy.ts'te; bu, oturum sayfa açıkken biterse devreye girer. */
export function AuthGuard({ children }: { children: React.ReactNode }) {
    return isLocalMode ? children : <SessionGuard>{children}</SessionGuard>
}

function SessionGuard({ children }: { children: React.ReactNode }) {
    const { user, loading } = useUser()
    const router = useRouter()
    const locked = isProtectedPath(usePathname()) && !user
    useEffect(() => {
        if (!loading && locked) router.replace('/auth')
    }, [loading, locked, router])
    return locked ? <PageLoading label="Oturum denetleniyor" /> : children
}
