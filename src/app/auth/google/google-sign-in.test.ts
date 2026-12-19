// @vitest-environment node
import { createHash } from 'crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const SITE = 'https://app.example.com';

const mocks = vi.hoisted(() => ({
  cookies: new Map<string, string>(),
  signInWithIdToken: vi.fn(),
  upsert: vi.fn(),
  fetch: vi.fn(),
}));

vi.mock('next/headers', () => ({
  cookies: async () => ({
    getAll: () => [],
    get: (name: string) => (mocks.cookies.has(name) ? { name, value: mocks.cookies.get(name) } : undefined),
  }),
}));
vi.mock('@supabase/ssr', () => ({
  createServerClient: (
    _url: string,
    _key: string,
    { cookies }: { cookies: { setAll: (c: { name: string; value: string; options: object }[]) => void } }
  ) => ({
    auth: {
      signInWithIdToken: async (credentials: unknown) => {
        const result = mocks.signInWithIdToken(credentials);
        if (!result.error) cookies.setAll([{ name: 'sb-session', value: 'session', options: { path: '/' } }]);
        return result;
      },
      getUser: async () => ({ data: { user: { id: 'user-1', email: 'a@example.com', user_metadata: { name: 'Ada' } } } }),
    },
  }),
}));
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ from: () => ({ upsert: mocks.upsert }) }) }));

import { GET as start } from './route';
import { GET as callback } from './callback/route';

/** Starts a sign-in, keeps its cookie as a browser would, and returns Google's URL. */
async function begin() {
  const res = await start();
  const cookie = res.cookies.get('google_oauth_flow')!;
  mocks.cookies.set(cookie.name, cookie.value);
  return { url: new URL(res.headers.get('location')!), cookie, setCookie: res.headers.get('set-cookie')! };
}

const comeBack = (params: Record<string, string>) =>
  callback(new Request(`${SITE}/auth/google/callback?${new URLSearchParams(params)}`));

beforeEach(() => {
  mocks.cookies.clear();
  mocks.signInWithIdToken.mockReset().mockReturnValue({ error: null });
  mocks.upsert.mockReset().mockResolvedValue({ error: null });
  mocks.fetch.mockReset().mockImplementation(async () => Response.json({ id_token: 'id-token', access_token: 'access-token' }));
  vi.stubGlobal('fetch', mocks.fetch);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.stubEnv('GOOGLE_OAUTH_CLIENT_ID', 'client-id');
  vi.stubEnv('GOOGLE_OAUTH_CLIENT_SECRET', 'client-secret');
  vi.stubEnv('NEXT_PUBLIC_SITE_URL', SITE);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('direct Google sign-in', () => {
  it.each(['GOOGLE_OAUTH_CLIENT_ID', 'GOOGLE_OAUTH_CLIENT_SECRET', 'NEXT_PUBLIC_SITE_URL'])(
    'is a 404 without %s',
    async (name) => {
      vi.stubEnv(name, '');
      expect((await start()).status).toBe(404);
      expect((await comeBack({ code: 'c', state: 's' })).status).toBe(404);
    }
  );

  it('sends the user to Google, which returns to this site', async () => {
    const { url, setCookie } = await begin();
    expect(url.origin + url.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(url.searchParams.get('redirect_uri')).toBe(`${SITE}/auth/google/callback`);
    expect(url.searchParams.get('scope')).toBe('openid email profile');
    expect(setCookie).toMatch(/HttpOnly/i);
    expect(setCookie).toMatch(/Secure/i);
    expect(setCookie).toMatch(/SameSite=lax/i);
  });

  it('signs in with tokens bound to this attempt, then ends it', async () => {
    const { url } = await begin();
    const res = await comeBack({ code: 'the-code', state: url.searchParams.get('state')! });

    const sent = mocks.fetch.mock.calls[0]![1].body as URLSearchParams;
    expect(sent.get('code')).toBe('the-code');
    expect(sent.get('redirect_uri')).toBe(url.searchParams.get('redirect_uri'));
    expect(createHash('sha256').update(sent.get('code_verifier')!).digest('base64url')).toBe(
      url.searchParams.get('code_challenge')
    );

    const credentials = mocks.signInWithIdToken.mock.calls[0]![0];
    expect(credentials).toMatchObject({ provider: 'google', token: 'id-token', access_token: 'access-token' });
    expect(createHash('sha256').update(credentials.nonce).digest('hex')).toBe(url.searchParams.get('nonce'));

    expect(mocks.upsert.mock.calls[0]![0]).toMatchObject({ id: 'user-1', email: 'a@example.com', full_name: 'Ada' });
    expect(res.headers.get('location')).toBe(`${SITE}/dashboard`);
    expect(res.cookies.get('sb-session')?.value).toBe('session');
    expect(res.cookies.get('google_oauth_flow')).toMatchObject({ value: '', maxAge: 0 });
  });

  it('refuses a return that this browser did not start', async () => {
    const { url } = await begin();
    const state = url.searchParams.get('state')!;

    const forged = await comeBack({ code: 'c', state: 'x'.repeat(state.length) });
    expect(forged.headers.get('location')).toBe(`${SITE}/auth/auth-code-error`);

    mocks.cookies.clear();
    const noCookie = await comeBack({ code: 'c', state });
    expect(noCookie.headers.get('location')).toBe(`${SITE}/auth/auth-code-error`);
    expect(mocks.fetch).not.toHaveBeenCalled();
  });

  it('goes back to the login page when the user cancels', async () => {
    const { url } = await begin();
    const res = await comeBack({ error: 'access_denied', state: url.searchParams.get('state')! });
    expect(res.headers.get('location')).toBe(`${SITE}/login`);
  });

  it.each([
    ['Google rejects the code', () => mocks.fetch.mockResolvedValue(Response.json({ id_token: 'i', access_token: 'a' }, { status: 400 }))],
    ['Google returns no ID token', () => mocks.fetch.mockResolvedValue(Response.json({ access_token: 'a' }))],
    ['Supabase rejects the token', () => mocks.signInWithIdToken.mockReturnValue({ error: new Error('bad token') })],
  ])('creates no session when %s', async (_name, fail) => {
    fail();
    const { url } = await begin();
    const res = await comeBack({ code: 'c', state: url.searchParams.get('state')! });
    expect(res.headers.get('location')).toBe(`${SITE}/auth/auth-code-error`);
    expect(res.cookies.get('sb-session')).toBeUndefined();
    expect(mocks.upsert).not.toHaveBeenCalled();
  });
});
