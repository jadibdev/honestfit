import { NextResponse } from 'next/server';
import { createSignInClient, syncProfile } from '@/lib/auth-session';

export async function GET(request: Request) {
    const { searchParams, origin } = new URL(request.url);
    const code = searchParams.get('code');

    if (code) {
        const { supabase, applyCookies } = await createSignInClient();
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error) {
            await syncProfile(supabase);

            // Behind a load balancer, the original host is in x-forwarded-host.
            const forwardedHost = request.headers.get('x-forwarded-host');
            const useForwardedHost = forwardedHost && process.env.NODE_ENV !== 'development';
            const base = useForwardedHost ? `https://${forwardedHost}` : origin;
            return applyCookies(NextResponse.redirect(`${base}/dashboard`));
        }
    }

    // return the user to an error page with instructions
    return NextResponse.redirect(`${origin}/auth/auth-code-error`);
}
