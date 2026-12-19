import { NextResponse } from 'next/server';
import { getBillingMode } from '@/lib/billing-mode';
import { isKvConfigured } from '@/lib/kv';

/**
 * Optional third-party integrations. The app runs with only Supabase plus a
 * user's own AI key; each integration below switches on only when its env vars
 * are present, and is a silent no-op otherwise.
 */

function has(...names: string[]): boolean {
  return names.every((name) => Boolean(process.env[name]?.trim()));
}

/** Error monitoring. The DSN is public by design (it ships to the browser). */
export function isSentryConfigured(): boolean {
  return has('NEXT_PUBLIC_SENTRY_DSN');
}

/** Product analytics and error tracking (browser and server). */
export function isPostHogConfigured(): boolean {
  return has('NEXT_PUBLIC_POSTHOG_KEY', 'NEXT_PUBLIC_POSTHOG_HOST');
}

/** Transactional email. Needs a key and a sender on a domain verified in Resend. */
export function isResendConfigured(): boolean {
  return has('RESEND_API_KEY', 'EMAIL_FROM');
}

/** Upstash / Vercel KV: rate limits, generation lock, per-key circuit breaker. */
export function isRedisConfigured(): boolean {
  return isKvConfigured();
}

/** Stripe checkout and webhooks (not used in BILLING_MODE=byok). */
export function isStripeConfigured(): boolean {
  return has('STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET');
}

export function getIntegrationStatus() {
  return {
    sentry: isSentryConfigured(),
    posthog: isPostHogConfigured(),
    resend: isResendConfigured(),
    redis: isRedisConfigured(),
    stripe: isStripeConfigured(),
  };
}

/**
 * Guard for every Stripe route: 404 in byok mode, 503 in the modes that
 * sell packs when Stripe keys are missing. Returns null when the route may proceed.
 */
export function stripeRouteGuard(): NextResponse | null {
  if (getBillingMode() === 'byok') {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  if (!isStripeConfigured()) {
    return NextResponse.json({ error: 'Payments are not configured' }, { status: 503 });
  }
  return null;
}
