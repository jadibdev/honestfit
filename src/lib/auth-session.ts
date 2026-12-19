import type { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { createClient as createAdminClient, type SupabaseClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { getSupabaseAdminKey, getSupabasePublishableKey, getSupabaseUrl } from '@/lib/supabase/keys';

/** Supabase client for a sign-in route. applyCookies puts the new session on the response. */
export async function createSignInClient() {
    const pending = new Map<string, { value: string; options: object }>();
    const cookieStore = await cookies();

    const supabase = createServerClient(getSupabaseUrl(), getSupabasePublishableKey(), {
        cookies: {
            getAll() {
                return cookieStore.getAll();
            },
            setAll(cookiesToSet) {
                cookiesToSet.forEach(({ name, value, options }) => pending.set(name, { value, options }));
            },
        },
    });

    return {
        supabase,
        applyCookies(response: NextResponse) {
            pending.forEach(({ value, options }, name) => response.cookies.set(name, value, options));
            return response;
        },
    };
}

/**
 * Copies the signed-in user's email, name and avatar to their profile. Uses the
 * service role: users may only update full_name and avatar_url on their own row.
 */
export async function syncProfile(supabase: SupabaseClient) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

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
    const { error } = await admin.from('profiles').upsert(payload, { onConflict: 'id', ignoreDuplicates: false });
    if (error) console.error('Failed to upsert profile during auth callback:', error.code);
}
