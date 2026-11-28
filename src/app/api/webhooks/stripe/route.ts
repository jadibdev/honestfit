import { NextResponse } from 'next/server';
import { stripeRouteGuard } from '@/lib/integrations';
import { headers } from 'next/headers';
import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';
import { applyCheckoutSessionCredit } from '@/lib/stripe-billing';
import { validateEnv } from '@/lib/env';
import { getSupabaseAdminKey, getSupabaseUrl } from '@/lib/supabase/keys';

export async function POST(req: Request) {
    // Stripe routes exist only in credits mode (BILLING_MODE=credits) with Stripe keys set.
    const unavailable = stripeRouteGuard();
    if (unavailable) return unavailable;

    try {
        validateEnv({ requireStripe: true });
    } catch (error: any) {
        console.error('Stripe webhook misconfigured:', error instanceof Error ? error.message : 'unknown');
        return NextResponse.json({ error: 'Stripe is not configured' }, { status: 503 });
    }

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, {
        typescript: true
    });
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    const body = await req.text();
    const headerPayload = await headers();
    const signature = headerPayload.get('stripe-signature');

    if (!webhookSecret || !signature) {
        return NextResponse.json({ error: 'Missing webhook secret or signature' }, { status: 400 });
    }

    let event: Stripe.Event;

    try {
        event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } catch (err: any) {
        console.error(`Webhook signature verification failed: ${err.message}`);
        return NextResponse.json({ error: 'Webhook signature verification failed' }, { status: 400 });
    }

    if (event.type === 'checkout.session.completed') {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.client_reference_id || session.metadata?.user_id;

        if (userId) {
            const supabase = createClient(
                getSupabaseUrl(),
                getSupabaseAdminKey()
            );

            try {
                const result = await applyCheckoutSessionCredit(supabase, session);
                if (result.status === 'already_processed') {
                    console.log(`[Idempotency] Duplicate webhook for session ${session.id}. Ignoring.`);
                }
            } catch (error: any) {
                console.error('Stripe webhook apply credit failed:', { sessionId: session.id, error: error?.message || error });
                return NextResponse.json({ error: 'Database update failed' }, { status: 500 });
            }
        }
    }

    return NextResponse.json({ received: true });
}

