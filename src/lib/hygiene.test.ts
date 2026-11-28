// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { isAuthorizedWebhook, readWebhookSecret } from './webhook-auth';
import { PublicError, errorResponse } from './http-errors';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.resetModules();
});

describe('welcome webhook auth', () => {
  it('fails closed when no secret is configured', () => {
    expect(isAuthorizedWebhook('anything', undefined)).toBe(false);
    expect(isAuthorizedWebhook('anything', '')).toBe(false);
  });

  it('requires an exact match', () => {
    expect(isAuthorizedWebhook(null, 's3cret')).toBe(false);
    expect(isAuthorizedWebhook('s3cre', 's3cret')).toBe(false);
    expect(isAuthorizedWebhook('s3cret', 's3cret')).toBe(true);
  });

  it('reads the secret from x-webhook-secret or a bearer token, not the query string', () => {
    expect(readWebhookSecret(new Headers({ 'x-webhook-secret': ' abc ' }))).toBe('abc');
    expect(readWebhookSecret(new Headers({ authorization: 'Bearer abc' }))).toBe('abc');
    expect(readWebhookSecret(new Headers())).toBeNull();
  });
});

describe('errorResponse', () => {
  it('never returns raw error messages for unexpected errors', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = errorResponse(new Error('relation "profiles" does not exist; key sk-abcdefghijklmnop'), 'ctx');
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(JSON.stringify(body)).not.toContain('profiles');
    expect(JSON.stringify(body)).not.toContain('sk-');
  });

  it('passes PublicError messages through with their status', async () => {
    const res = errorResponse(new PublicError(400, 'Could not read that PDF.'), 'ctx');
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('Could not read that PDF.');
  });
});

describe('dev auth bypass', () => {
  it('is off on Vercel even when the flags are set', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('VERCEL', '1');
    vi.stubEnv('DEV_AUTH_BYPASS', 'true');
    const { isDevAuthBypassEnabledServer } = await import('./dev-mode');
    expect(isDevAuthBypassEnabledServer()).toBe(false);
  });

  it('is off in production builds', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('VERCEL', '');
    vi.stubEnv('DEV_AUTH_BYPASS', 'true');
    vi.stubEnv('NEXT_PUBLIC_DEV_AUTH_BYPASS', 'true');
    const { isDevAuthBypassEnabledServer, isDevAuthBypassEnabledClient } = await import('./dev-mode');
    expect(isDevAuthBypassEnabledServer()).toBe(false);
    expect(isDevAuthBypassEnabledClient()).toBe(false);
  });
});
