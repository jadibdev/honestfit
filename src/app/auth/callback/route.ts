import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import { getSupabaseAdminKey, getSupabasePublishableKey, getSupabaseUrl } from '@/lib/supabase/keys';

export async function GET(request: Request) {
    const { searchParams, origin } = new URL(request.url);
    const code = searchParams.get('code');
    // if "next" is in param, use it as the redirect URL
    const next = searchParams.get('next') ?? '/dashboard';

    if (code) {
        // Capture cookies to set on the response later
        const cookieMap = new Map();

        // Use Next.js headers cookies for reading
        const cookieStore = await cookies();

        const supabase = createServerClient(
            getSupabaseUrl(),
            getSupabasePublishableKey(),
            {
                cookies: {
                    getAll() {
                        return cookieStore.getAll();
                    },
                    setAll(cookiesToSet) {
                        cookiesToSet.forEach(({ name, value, options }) =>
                            cookieMap.set(name, { value, options })
                        );
                    },
                },
            }
        );
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error) {
            // --- SYNC PROFILE DATA ---
            // Runs with the service role: users may only update full_name/avatar_url
            // on their own row (see migration 20261126000000), so the sync of email
            // and the initial insert happen server-side.
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                const fullName = user.user_metadata?.full_name || user.user_metadata?.name || '';
                const avatarUrl = user.user_metadata?.avatar_url || user.user_metadata?.picture || '';
                const payload: Record<string, string> = {
                    id: user.id,
                    email: user.email || `unknown+${user.id}@users.invalid`,
                    updated_at: new Date().toISOString(),
                };
                if (fullName) payload.full_name = fullName;
                if (avatarUrl) payload.avatar_url = avatarUrl;

                const admin = createAdminClient(getSupabaseUrl(), getSupabaseAdminKey(), {
                    auth: { autoRefreshToken: false, persistSession: false },
                });
                const { error: profileError } = await admin
                    .from('profiles')
                    .upsert(payload, { onConflict: 'id', ignoreDuplicates: false });
                if (profileError) {
                    console.error('Failed to upsert profile during auth callback:', profileError.code);
                }
            }
            // -------------------------------

            const forwardedHost = request.headers.get('x-forwarded-host'); // original origin before load balancer
            const isLocalEnv = process.env.NODE_ENV === 'development';
            let response;

            if (isLocalEnv) {
                // we can be sure that there is no load balancer in between, so no need to watch for X-Forwarded-Host
                response = NextResponse.redirect(`${origin}${next}`);
            } else if (forwardedHost) {
                response = NextResponse.redirect(`https://${forwardedHost}${next}`);
            } else {
                response = NextResponse.redirect(`${origin}${next}`);
            }

            // Apply the cookies to the response
            cookieMap.forEach((cookie, name) => {
                response.cookies.set(name, cookie.value, cookie.options);
            });

            return response;
        }
    }

    // return the user to an error page with instructions
    return NextResponse.redirect(`${origin}/auth/auth-code-error`);
}
