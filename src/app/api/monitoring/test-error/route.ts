import { NextResponse } from 'next/server';
import { isAuthorizedWebhook } from '@/lib/webhook-auth';

export const dynamic = 'force-dynamic';

/**
 * Throws a harmless error so the operator can check that server-side errors
 * reach PostHog (via onRequestError in src/instrumentation.ts).
 *
 * Not public: 404 unless CRON_SECRET is set and the request carries
 * `Authorization: Bearer <CRON_SECRET>`.
 */
export async function GET(req: Request) {
  const expected = process.env.CRON_SECRET;
  const auth = req.headers.get('authorization');
  const provided = auth?.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : null;
  if (!expected || !isAuthorizedWebhook(provided, expected)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  throw new Error('Honestfit monitoring test error (safe to ignore)');
}
