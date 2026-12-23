import type { SupabaseClient } from '@supabase/supabase-js';

const REQUEST_TIMEOUT_MS = 10_000;
const LOOKUPS = 5;
const LOOKUP_INTERVAL_MS = 2_000;

/**
 * True once this checkout session's purchase is credited, false if that can't be
 * confirmed in time. The server credits on request and the Stripe webhook credits
 * on its own, so a lost reply from the server doesn't mean the purchase failed.
 */
export async function confirmPurchase(supabase: SupabaseClient, sessionId: string): Promise<boolean> {
    try {
        const res = await fetch('/api/stripe/verify-session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId }),
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
        if (res.ok) return true;
    } catch (error) {
        console.error('Purchase verification request failed:', error);
    }

    for (let lookup = 0; lookup < LOOKUPS; lookup++) {
        if (lookup > 0) await new Promise((resolve) => setTimeout(resolve, LOOKUP_INTERVAL_MS));
        const { data } = await supabase
            .from('purchases')
            .select('id')
            .eq('stripe_session_id', sessionId)
            .abortSignal(AbortSignal.timeout(REQUEST_TIMEOUT_MS))
            .maybeSingle();
        if (data) return true;
    }
    return false;
}
