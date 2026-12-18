// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'fs';
import path from 'path';
import { getIntegrationStatus, stripeRouteGuard } from './integrations';

const ENV_KEYS = [
  'NEXT_PUBLIC_SENTRY_DSN', 'NEXT_PUBLIC_POSTHOG_KEY', 'NEXT_PUBLIC_POSTHOG_HOST',
  'RESEND_API_KEY', 'EMAIL_FROM', 'KV_REST_API_URL', 'KV_REST_API_TOKEN',
  'STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET', 'BILLING_MODE', 'NEXT_PUBLIC_BILLING_MODE',
];

afterEach(() => vi.unstubAllEnvs());

function clearAll() {
  for (const key of ENV_KEYS) vi.stubEnv(key, '');
}

describe('optional integrations', () => {
  it('are all off with only Supabase configured', () => {
    clearAll();
    expect(getIntegrationStatus()).toEqual({
      sentry: false, posthog: false, resend: false, redis: false, stripe: false,
    });
  });

  it('switch on only when every required variable is present', () => {
    clearAll();
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_KEY', 'phc_x');
    vi.stubEnv('RESEND_API_KEY', 're_x');
    vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_x');
    expect(getIntegrationStatus()).toMatchObject({ posthog: false, resend: false, stripe: false });

    vi.stubEnv('NEXT_PUBLIC_POSTHOG_HOST', 'https://eu.posthog.com');
    vi.stubEnv('EMAIL_FROM', 'App <hello@example.com>');
    vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'whsec_x');
    vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', 'https://k@o1.ingest.sentry.io/1');
    vi.stubEnv('KV_REST_API_URL', 'https://kv.example.com');
    vi.stubEnv('KV_REST_API_TOKEN', 't');
    expect(getIntegrationStatus()).toEqual({
      sentry: true, posthog: true, resend: true, redis: true, stripe: true,
    });
  });

  it('treats whitespace-only values as missing', () => {
    clearAll();
    vi.stubEnv('NEXT_PUBLIC_SENTRY_DSN', '   ');
    expect(getIntegrationStatus().sentry).toBe(false);
  });
});

describe('stripeRouteGuard', () => {
  it('404s in byok mode', () => {
    clearAll();
    vi.stubEnv('BILLING_MODE', 'byok');
    expect(stripeRouteGuard()?.status).toBe(404);
  });

  it.each(['credits', 'hybrid'])('503s in %s mode without Stripe keys', (mode) => {
    clearAll();
    vi.stubEnv('BILLING_MODE', mode);
    expect(stripeRouteGuard()?.status).toBe(503);
  });

  it.each(['credits', 'hybrid'])('lets the route run in %s mode with Stripe keys', (mode) => {
    clearAll();
    vi.stubEnv('BILLING_MODE', mode);
    vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_x');
    vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'whsec_x');
    expect(stripeRouteGuard()).toBeNull();
  });
});

describe('no hardcoded Sentry project', () => {
  const root = path.resolve(__dirname, '../..');
  it.each(['next.config.mjs', 'sentry.server.config.ts', 'sentry.edge.config.ts', 'src/instrumentation-client.ts', 'src/app/providers.tsx'])(
    '%s has no hardcoded DSN or org',
    (file) => {
      const src = readFileSync(path.join(root, file), 'utf-8');
      expect(src).not.toMatch(/ingest\.(de\.)?sentry\.io/);
      expect(src).not.toMatch(/org:\s*["']/);
    }
  );
});
