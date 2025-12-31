import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
    let supabaseResponse = NextResponse.next({
        request,
    })

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll()
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
                    supabaseResponse = NextResponse.next({
                        request,
                    })
                    cookiesToSet.forEach(({ name, value, options }) =>
                        supabaseResponse.cookies.set(name, value, options)
                    )
                },
            },
        }
    )

    const {
        data: { user },
    } = await supabase.auth.getUser()

    const pathname = request.nextUrl.pathname

    // Public paths that don't need auth
    const publicPaths = ['/login', '/auth/callback', '/onboarding']
    const isPublicPath = publicPaths.some(path => pathname.startsWith(path))

    // Protected routes - redirect to login if not authenticated
    const protectedPaths = ['/dashboard', '/office', '/workspace', '/profile', '/settings', '/calendar', '/files', '/channels', '/updates', '/ceo']
    const isProtectedPath = protectedPaths.some(path => pathname.startsWith(path))

    // Redirect unauthenticated users to login
    if (isProtectedPath && !user) {
        const url = request.nextUrl.clone()
        url.pathname = '/login'
        return NextResponse.redirect(url)
    }

    // Handle authenticated users
    if (user) {
        // Redirect from login to dashboard (or onboarding)
        if (pathname === '/login') {
            // Check if user completed onboarding
            const { data: profile } = await supabase
                .from('profiles')
                .select('onboarding_completed, organization_id')
                .eq('id', user.id)
                .single()

            const url = request.nextUrl.clone()

            // If no profile or not onboarded, go to onboarding
            if (!profile?.onboarding_completed || !profile?.organization_id) {
                url.pathname = '/onboarding'
            } else {
                url.pathname = '/dashboard'
            }

            return NextResponse.redirect(url)
        }

        // Redirect authenticated users from root to dashboard
        if (pathname === '/') {
            const url = request.nextUrl.clone()
            url.pathname = '/dashboard'
            return NextResponse.redirect(url)
        }

        // Check onboarding for protected paths (except onboarding itself)
        if (isProtectedPath && pathname !== '/onboarding') {
            const { data: profile } = await supabase
                .from('profiles')
                .select('onboarding_completed, organization_id')
                .eq('id', user.id)
                .single()

            // Redirect to onboarding if not completed
            if (!profile?.onboarding_completed || !profile?.organization_id) {
                const url = request.nextUrl.clone()
                url.pathname = '/onboarding'
                return NextResponse.redirect(url)
            }
        }

        // Redirect away from onboarding if already completed
        if (pathname === '/onboarding') {
            const { data: profile } = await supabase
                .from('profiles')
                .select('onboarding_completed, organization_id')
                .eq('id', user.id)
                .single()

            if (profile?.onboarding_completed && profile?.organization_id) {
                const url = request.nextUrl.clone()
                url.pathname = '/dashboard'
                return NextResponse.redirect(url)
            }
        }
    }

    return supabaseResponse
}
