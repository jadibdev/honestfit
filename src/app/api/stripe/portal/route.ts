import { NextResponse } from 'next/server';
import { stripeRouteGuard } from '@/lib/integrations';
import { errorResponse } from '@/lib/http-errors';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import Stripe from 'stripe';
import { validateEnv } from '@/lib/env';
import { getSupabasePublishableKey, getSupabaseUrl } from '@/lib/supabase/keys';

// Lazy init inside handler

export async function POST(request: Request) {
    // Stripe routes exist only in credits mode (BILLING_MODE=credits) with Stripe keys set.
    const unavailable = stripeRouteGuard();
    if (unavailable) return unavailable;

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
                        // Optional: handle cookie setting server-side if needed
                    }
                }
            }
        );

        // Initialize Stripe lazily
        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, {
            typescript: true,
        });

        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // 1. Get Customer ID from DB
        const { data: profile } = await supabase
            .from('profiles')
            .select('stripe_customer_id')
            .eq('id', user.id)
            .single();

        if (!profile?.stripe_customer_id) {
            return NextResponse.json({ error: 'No billing history found.' }, { status: 400 });
        }

        // 2. Create Portal Session
        const session = await stripe.billingPortal.sessions.create({
            customer: profile.stripe_customer_id,
            return_url: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/dashboard/settings`,
        });

        return NextResponse.json({ url: session.url });
    } catch (error: any) {
        return errorResponse(error, 'Stripe portal failed', 'Could not open the billing portal. Please try again.');
    }
}
