import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getSupabaseAdminKey, getSupabaseUrl } from '@/lib/supabase/keys';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };
const QUERY_TIMEOUT_MS = 5000;

const down = () => NextResponse.json({ ok: false }, { status: 503, headers: NO_STORE });

/**
 * Public health check for the uptime workflow (.github/workflows/health-check.yml).
 *
 * Returns `{ ok: true }` when the app can reach its database, otherwise a bare
 * 503. The query is fixed (head-only, no rows returned), the request can't
 * change it, and the response never carries env values or error text.
 */
export async function GET() {
  const url = getSupabaseUrl();
  const key = getSupabaseAdminKey();
  if (!url || !key) return down();

  try {
    const admin = createClient(url, key, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { error } = await admin
      .from('profiles')
      .select('id', { head: true })
      .limit(1)
      .abortSignal(AbortSignal.timeout(QUERY_TIMEOUT_MS));
    if (error) {
      console.error(`Health check query failed (${error.code ?? 'unknown'})`);
      return down();
    }
  } catch {
    console.error('Health check query threw');
    return down();
  }

  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
