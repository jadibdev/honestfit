// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getClientIp } from './client-ip';
import { isHostedMode } from './deployment';
import { allowAllLimiter, createLimiter, failClosedLimiter, type Limiter } from './ratelimit';
import { enforceRateLimit } from './ratelimit-response';
import { APP_CONFIG, getMaxStoredApplications } from './config';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('getClientIp', () => {
  it('uses the first x-forwarded-for entry', () => {
    expect(getClientIp(new Headers({ 'x-forwarded-for': ' 203.0.113.7 , 10.0.0.1, 10.0.0.2' }))).toBe('203.0.113.7');
  });

  it('falls back to x-real-ip, then "unknown"', () => {
    expect(getClientIp(new Headers({ 'x-real-ip': '198.51.100.4' }))).toBe('198.51.100.4');
    expect(getClientIp(new Headers({ 'x-forwarded-for': ' , ' , 'x-real-ip': '198.51.100.4' }))).toBe('198.51.100.4');
    expect(getClientIp(new Headers())).toBe('unknown');
  });
});

describe('isHostedMode', () => {
  it('honours HOSTED_MODE explicitly', () => {
    vi.stubEnv('VERCEL', '1');
    vi.stubEnv('HOSTED_MODE', 'false');
    expect(isHostedMode()).toBe(false);
    vi.stubEnv('VERCEL', '');
    vi.stubEnv('HOSTED_MODE', 'true');
    expect(isHostedMode()).toBe(true);
  });

  it('treats Vercel deployments as hosted by default', () => {
    vi.stubEnv('HOSTED_MODE', '');
    vi.stubEnv('VERCEL', '1');
    expect(isHostedMode()).toBe(true);
    vi.stubEnv('VERCEL', '');
    expect(isHostedMode()).toBe(false);
  });
});

describe('createLimiter without Redis', () => {
  const algo = {} as Parameters<typeof createLimiter>[0];

  it('fails closed in hosted mode', async () => {
    const limiter = createLimiter(algo, 'test', { kvConfigured: false, hosted: true });
    expect(limiter).toBe(failClosedLimiter);
    await expect(limiter.limit('x')).rejects.toThrow(/Redis/);
  });

  it('allows all (with a warning) when self-hosted', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const limiter = createLimiter(algo, 'test', { kvConfigured: false, hosted: false });
    expect(limiter).toBe(allowAllLimiter);
    await expect(limiter.limit('x')).resolves.toMatchObject({ success: true });
    expect(warn.mock.calls.length).toBeLessThanOrEqual(1);
  });
});

describe('enforceRateLimit', () => {
  it('returns null when allowed', async () => {
    expect(await enforceRateLimit(allowAllLimiter, 'x')).toBeNull();
  });

  it('returns 429 with Retry-After when limited', async () => {
    const limited: Limiter = {
      limit: async () => ({ success: false, limit: 1, remaining: 0, reset: Date.now() + 90_000, pending: Promise.resolve() }),
    };
    const res = await enforceRateLimit(limited, 'x');
    expect(res?.status).toBe(429);
    expect(Number(res?.headers.get('Retry-After'))).toBeGreaterThan(60);
    expect((await res?.json()).error).toMatch(/2 minutes/);
  });

  it('returns 503 when the limiter is unavailable (fail closed)', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await enforceRateLimit(failClosedLimiter, 'x');
    expect(res?.status).toBe(503);
  });
});

describe('getMaxStoredApplications', () => {
  it('defaults to the config value', () => {
    vi.stubEnv('MAX_STORED_APPLICATIONS', '');
    expect(getMaxStoredApplications()).toBe(APP_CONFIG.LIMITS.MAX_STORED_APPLICATIONS);
  });

  it('accepts a positive integer override and ignores junk', () => {
    vi.stubEnv('MAX_STORED_APPLICATIONS', '10');
    expect(getMaxStoredApplications()).toBe(10);
    vi.stubEnv('MAX_STORED_APPLICATIONS', '-3');
    expect(getMaxStoredApplications()).toBe(APP_CONFIG.LIMITS.MAX_STORED_APPLICATIONS);
  });
});
