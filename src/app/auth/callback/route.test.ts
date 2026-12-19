// @vitest-environment node
import { expect, it, vi } from 'vitest';

vi.mock('@/lib/auth-session', () => ({
  createSignInClient: async () => ({
    supabase: { auth: { exchangeCodeForSession: async () => ({ error: null }) } },
    applyCookies: (response: Response) => response,
  }),
  syncProfile: async () => {},
}));

import { GET } from './route';

it('always lands on the dashboard of this site, whatever "next" says', async () => {
  for (const next of ['@evil.example', '.evil.example', '//evil.example']) {
    const res = await GET(new Request(`https://app.example.com/auth/callback?code=c&next=${encodeURIComponent(next)}`));
    expect(res.headers.get('location')).toBe('https://app.example.com/dashboard');
  }
});
