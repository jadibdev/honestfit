import { NextResponse } from 'next/server';
import { stripeRouteGuard } from '@/lib/integrations';
import { errorResponse } from '@/lib/http-errors';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies, headers } from 'next/headers';
import Stripe from 'stripe';
import { standardRatelimit } from '@/lib/ratelimit';
import { enforceRateLimit } from '@/lib/ratelimit-response';
import { getClientIp } from '@/lib/client-ip';
import { applyCheckoutSessionCredit } from '@/lib/stripe-billing';
import { validateEnv } from '@/lib/env';
import { getSupabaseAdminKey, getSupabasePublishableKey, getSupabaseUrl } from '@/lib/supabase/keys';

export async function POST(request: Request) {
    // Stripe routes exist only in credits mode (BILLING_MODE=credits) with Stripe keys set.
    const unavailable = stripeRouteGuard();
    if (unavailable) return unavailable;

  // Rate limit (fails closed when Redis is unavailable in hosted mode)
  const limited = await enforceRateLimit(standardRatelimit, getClientIp(await headers()));
  if (limited) return limited;

  try {
    validateEnv({ requireStripe: true });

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
            try {
              cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
            } catch {
              // Server component context can throw on set
            }
          },
        },
      }
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({} as { sessionId?: string }));
    const sessionId = body.sessionId;
    if (!sessionId || typeof sessionId !== 'string') {
      return NextResponse.json({ error: 'Missing sessionId' }, { status: 400 });
    }

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, { typescript: true });
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== 'paid') {
      return NextResponse.json({ error: 'Session not paid' }, { status: 400 });
    }

    const userRef = session.client_reference_id || session.metadata?.user_id;
    if (userRef !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const supabaseAdmin = createClient(
      getSupabaseUrl(),
      getSupabaseAdminKey()
    );

    const result = await applyCheckoutSessionCredit(supabaseAdmin, session);
    return NextResponse.json({
      success: true,
      status: result.status,
    });
  } catch (error: any) {
    return errorResponse(error, 'Verify checkout session failed', 'Failed to verify session');
  }
}
