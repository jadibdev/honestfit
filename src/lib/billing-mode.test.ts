import { afterEach, describe, expect, it, vi } from 'vitest';
import { getBillingMode, isCreditsMode, parseBillingMode } from './billing-mode';
import { checkEntitlement } from './pricing';
import { APP_CONFIG } from './config';
import type { DbProfile } from './types';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('parseBillingMode', () => {
  it('defaults to byok', () => {
    expect(parseBillingMode(undefined)).toBe('byok');
    expect(parseBillingMode('')).toBe('byok');
    expect(parseBillingMode('nonsense')).toBe('byok');
  });

  it('recognises credits case-insensitively', () => {
    expect(parseBillingMode('credits')).toBe('credits');
    expect(parseBillingMode(' CREDITS ')).toBe('credits');
  });

  it('recognises hybrid case-insensitively', () => {
    expect(parseBillingMode(' Hybrid ')).toBe('hybrid');
  });
});

describe('getBillingMode', () => {
  it('reads BILLING_MODE', () => {
    vi.stubEnv('BILLING_MODE', 'credits');
    expect(getBillingMode()).toBe('credits');
    expect(isCreditsMode()).toBe(true);
  });

  it('is byok when unset', () => {
    vi.stubEnv('BILLING_MODE', '');
    vi.stubEnv('NEXT_PUBLIC_BILLING_MODE', '');
    expect(getBillingMode()).toBe('byok');
    expect(isCreditsMode()).toBe(false);
  });
});

describe('checkEntitlement by mode', () => {
  const exhausted = {
    generation_count: APP_CONFIG.LIMITS.FREE_LIMIT + 5,
    generations_remaining: 0,
    credits: 0,
  } as DbProfile;

  it('byok always grants access and never deducts, even with no balance or profile', () => {
    expect(checkEntitlement(exhausted, 'byok')).toEqual({ hasAccess: true, isGenerationDeduction: false });
    expect(checkEntitlement(null, 'byok')).toEqual({ hasAccess: true, isGenerationDeduction: false });
  });

  it('credits mode denies an exhausted profile', () => {
    expect(checkEntitlement(exhausted, 'credits')).toMatchObject({ hasAccess: false });
  });

  it('credits mode counts legacy credits as balance', () => {
    expect(checkEntitlement({ ...exhausted, credits: 1 } as DbProfile, 'credits')).toEqual({
      hasAccess: true,
      isGenerationDeduction: true,
    });
  });
});
