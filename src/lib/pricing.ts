import { DbProfile } from './types';
import { APP_CONFIG } from './config';
import type { BillingMode } from './billing-mode';

/** Generations the user has paid for and not used yet. */
export function paidBalance(profile: DbProfile | null): number {
    return (profile?.generations_remaining || 0) + (profile?.credits || 0);
}

/**
 * Pre-check before doing expensive work. In BYOK mode the user pays their own
 * provider, so there is nothing to check. In credits mode the authoritative,
 * atomic check is the increment_usage RPC; this only gives an early, friendly error.
 */
export function checkEntitlement(profile: DbProfile | null, mode: BillingMode = 'credits') {
    if (mode === 'byok') return { hasAccess: true, isGenerationDeduction: false };
    if (!profile) return { hasAccess: false, isGenerationDeduction: false, error: 'no_profile' };

    const generationCount = profile.generation_count || 0;
    const freeLimit = APP_CONFIG.LIMITS.FREE_LIMIT;

    // 1. Free allowance
    if (generationCount < freeLimit) {
        return { hasAccess: true, isGenerationDeduction: false };
    }

    // 2. Paid balance
    if (paidBalance(profile) > 0) {
        return { hasAccess: true, isGenerationDeduction: true };
    }

    return { hasAccess: false, isGenerationDeduction: false, error: 'generation_balance_empty' };
}
