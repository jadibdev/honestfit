import { NextResponse } from 'next/server';
import { stripeRouteGuard } from '@/lib/integrations';
import { errorResponse } from '@/lib/http-errors';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import Stripe from 'stripe';
import { APP_CONFIG, GenerationPackId } from '@/lib/config';
import { standardRatelimit } from '@/lib/ratelimit';
import { enforceRateLimit } from '@/lib/ratelimit-response';
import { getClientIp } from '@/lib/client-ip';
import { headers } from 'next/headers';
import { validateEnv } from '@/lib/env';
import { getSupabasePublishableKey, getSupabaseUrl } from '@/lib/supabase/keys';

// Lazy init inside handler to prevent build-time errors
// const stripe = new Stripe(...);

export async function POST(request: Request) {
    // Stripe routes don't exist in byok mode, and need the Stripe keys set.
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
                    getAll() { return cookieStore.getAll() },
                    setAll(cookiesToSet) {
                        try {
                            cookiesToSet.forEach(({ name, value, options }) =>
                                cookieStore.set(name, value, options)
                            )
                        } catch { }
                    }
                }
            }
        );

        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();
        const packId = body.packId as GenerationPackId | undefined;
        const pack = packId ? APP_CONFIG.PACKS[packId] : undefined;

        if (!packId || !pack) {
            return NextResponse.json({ error: 'Invalid pack selection' }, { status: 400 });
        }

        // Initialize Stripe lazily
        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, {
            typescript: true,
        });

        const priceData: Stripe.Checkout.SessionCreateParams.LineItem.PriceData = {
            currency: 'usd',
            product_data: {
                name: `Honestfit ${pack.generations} Job Applications`,
                description: `One-time purchase. Includes resumes + cover letters (up to ${pack.generations} tailored job applications).`,
            },
            unit_amount: pack.price_cents,
        };

        const metadata = {
            user_id: user.id,
            pack_id: packId,
            generations: String(pack.generations),
        };

        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: [
                {
                    price_data: priceData,
                    quantity: 1,
                },
            ],
            mode: 'payment',
            customer_creation: 'always', // the billing portal needs a Stripe customer
            success_url: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/dashboard?success=true&pack=${packId}&session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/dashboard?canceled=true`,
            client_reference_id: user.id,
            metadata: metadata,
        });

        return NextResponse.json({ url: session.url });
    } catch (error: any) {
        return errorResponse(error, 'Stripe checkout failed', 'Could not start checkout. Please try again.');
    }
}
