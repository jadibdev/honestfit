import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getSupabaseAdminKey, getSupabaseUrl } from '@/lib/supabase/keys';
import { isAuthorizedWebhook } from '@/lib/webhook-auth';

export const dynamic = 'force-dynamic';

/**
 * Keeps a free-tier Supabase project from pausing after about 7 days without
 * activity. Vercel Cron calls it daily (see vercel.json) and sends
 * `Authorization: Bearer <CRON_SECRET>`.
 *
 * Fails closed: 503 unless CRON_SECRET and the Supabase env are set, 401 for
 * any other caller. The query is a head-only read (no rows returned), and the
 * response carries no data.
 */
export async function GET(req: Request) {
  const expected = process.env.CRON_SECRET;
  const url = getSupabaseUrl();
  const key = getSupabaseAdminKey();
  if (!expected || !url || !key) {
    return NextResponse.json({ error: 'Keep-alive is not configured' }, { status: 503 });
  }

  const auth = req.headers.get('authorization');
  const provided = auth?.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : null;
  if (!isAuthorizedWebhook(provided, expected)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const admin = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error } = await admin.from('profiles').select('id', { head: true }).limit(1);
  if (error) {
    console.error(`Keep-alive query failed (${error.code ?? 'unknown'})`);
    return NextResponse.json({ ok: false }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
