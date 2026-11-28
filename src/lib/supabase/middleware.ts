import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { getSupabasePublishableKey, getSupabaseUrl } from '@/lib/supabase/keys'

export async function updateSession(request: NextRequest) {
    let response = NextResponse.next({
        request: {
            headers: request.headers,
        },
    })

    // Create an unmodified response first to attach cookies to.
    // We will check for session later.

    // If env vars are missing (e.g. during build/test), skip Supabase
    const supabaseUrl = getSupabaseUrl()
    const publishableKey = getSupabasePublishableKey()
    if (!supabaseUrl || !publishableKey) {
        return response;
    }

    const supabase = createServerClient(
        supabaseUrl,
        publishableKey,
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll()
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value, options }) => {
                        request.cookies.set(name, value)
                    })
                    response = NextResponse.next({
                        request,
                    })
                    cookiesToSet.forEach(({ name, value, options }) =>
                        response.cookies.set(name, value, options)
                    )
                },
            },
        }
    )

    // This will refresh the session if needed
    try {
        await supabase.auth.getUser()
    } catch (error) {
        console.error('Proxy: failed to refresh user session:', error instanceof Error ? error.name : 'unknown');
    }

    return response
}
