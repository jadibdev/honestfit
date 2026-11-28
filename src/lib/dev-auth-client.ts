import type { SupabaseClient, User } from '@supabase/supabase-js';
import { isDevAuthBypassEnabledClient } from '@/lib/dev-mode';

interface BootstrapResponse {
  email: string;
}

let bootstrapPromise: Promise<User | null> | null = null;

async function bootstrapAndSignIn(supabase: SupabaseClient): Promise<User | null> {
  const bypassPassword = process.env.NEXT_PUBLIC_DEV_AUTH_BYPASS_PASSWORD;
  if (!bypassPassword) {
    throw new Error(
      'NEXT_PUBLIC_DEV_AUTH_BYPASS_PASSWORD is missing for local auth bypass.'
    );
  }

  const bootstrapRes = await fetch('/api/dev/bootstrap-auth', { method: 'POST' });
  if (!bootstrapRes.ok) {
    let details = '';
    try {
      const body = await bootstrapRes.json();
      details = String(body?.error || '');
    } catch {
      // ignore parse errors
    }
    throw new Error(
      details
        ? `Local auth bootstrap failed: ${details}`
        : `Local auth bootstrap failed (${bootstrapRes.status})`
    );
  }

  const { email } = (await bootstrapRes.json()) as BootstrapResponse;
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password: bypassPassword,
  });

  if (signInError) {
    throw signInError;
  }

  const {
    data: { user: authenticatedUser },
  } = await supabase.auth.getUser();

  return authenticatedUser ?? null;
}

export async function ensureClientSession(
  supabase: SupabaseClient
): Promise<User | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) return user;
  if (!isDevAuthBypassEnabledClient()) return null;

  if (!bootstrapPromise) {
    bootstrapPromise = bootstrapAndSignIn(supabase).finally(() => {
      bootstrapPromise = null;
    });
  }

  return bootstrapPromise;
}
