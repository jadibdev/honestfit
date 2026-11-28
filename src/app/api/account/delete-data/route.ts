import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@/lib/supabase/server';
import { getSupabaseAdminKey, getSupabaseUrl } from '@/lib/supabase/keys';
import { standardRatelimit } from '@/lib/ratelimit';
import { enforceRateLimit } from '@/lib/ratelimit-response';
import { errorResponse } from '@/lib/http-errors';

const bodySchema = z.object({
  // history: saved applications and support tickets; the account stays.
  // account: everything above plus the profile and the login itself.
  scope: z.enum(['history', 'account']),
});

/**
 * "Delete my data". Runs with the service role because users have no DELETE
 * rights on these tables. Requires a JSON body, which blocks simple cross-site form posts.
 */
export async function POST(req: Request) {
  if (!req.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
    return NextResponse.json({ error: 'Expected application/json' }, { status: 415 });
  }

  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const limited = await enforceRateLimit(standardRatelimit, `delete-data:${user.id}`);
  if (limited) return limited;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  try {
    const admin = createClient(getSupabaseUrl(), getSupabaseAdminKey(), {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { error: appsError } = await admin.from('applications').delete().eq('user_id', user.id);
    if (appsError) throw new Error(`applications delete failed (${appsError.code})`);

    // support_tickets.user_id references auth.users without ON DELETE CASCADE,
    // so tickets must be removed before the auth user.
    const { error: ticketsError } = await admin.from('support_tickets').delete().eq('user_id', user.id);
    if (ticketsError) throw new Error(`support_tickets delete failed (${ticketsError.code})`);

    if (parsed.data.scope === 'account') {
      // Cascades to profiles, and from there to applications and purchases.
      const { error: userError } = await admin.auth.admin.deleteUser(user.id);
      if (userError) throw new Error(`auth user delete failed (${userError.status ?? 'unknown'})`);
      await supabase.auth.signOut().catch(() => undefined);
    }

    return NextResponse.json({ deleted: parsed.data.scope });
  } catch (error) {
    return errorResponse(error, 'Delete my data failed', 'Could not delete your data. Please try again.');
  }
}
