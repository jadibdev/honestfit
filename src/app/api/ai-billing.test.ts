// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AI_KEY_HEADER } from '@/lib/ai/constants';
import { APP_CONFIG } from '@/lib/config';

const USER_KEY = 'sk-user-0123456789abcdefghijklmn';
const OPERATOR_KEY = 'sk-operator-0123456789abcdefghij';

const state = vi.hoisted(() => ({
  profile: { generation_count: 0, generations_remaining: 0, credits: 0 },
  keysUsed: [] as string[],
  aiFails: false,
  redis: new Map<string, number>(),
  redisFails: false,
}));

const userClient = vi.hoisted(() => ({
  auth: { getUser: async () => ({ data: { user: { id: 'user-1' } } }) },
  from: () => ({ select: () => ({ eq: () => ({ single: async () => ({ data: { ...state.profile } }) }) }) }),
}));

vi.mock('next/headers', () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ getAll: () => [], set: () => {} }),
}));
vi.mock('@supabase/ssr', () => ({ createServerClient: () => userClient }));
vi.mock('@/lib/supabase/server', () => ({ createServerClient: async () => userClient }));

// Same decisions as the increment_usage / restore_usage SQL, which schema.test.ts runs for real.
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    rpc: async (name: string, args: { free_limit: number; charged_bucket: string }) => {
      const p = state.profile;
      if (name === 'increment_usage') {
        const bucket =
          p.generation_count < args.free_limit ? 'free'
          : p.generations_remaining > 0 ? 'generations'
          : p.credits > 0 ? 'credits'
          : 'none';
        if (bucket !== 'none') p.generation_count += 1;
        if (bucket === 'generations') p.generations_remaining -= 1;
        if (bucket === 'credits') p.credits -= 1;
        return { data: bucket, error: null };
      }
      if (name !== 'restore_usage') throw new Error(`Unexpected RPC ${name}`);
      p.generation_count -= 1;
      if (args.charged_bucket === 'generations') p.generations_remaining += 1;
      if (args.charged_bucket === 'credits') p.credits += 1;
      return { data: null, error: null };
    },
  }),
}));

vi.mock('@vercel/kv', () => ({
  kv: {
    set: async () => 'OK',
    del: async () => 1,
    expire: async () => 1,
    incr: async (key: string) => {
      if (state.redisFails) throw new Error('redis down');
      const value = (state.redis.get(key) ?? 0) + 1;
      state.redis.set(key, value);
      return value;
    },
  },
}));

vi.mock('@/lib/generator', () => ({
  generateResume: async ({ ai }: { ai: { apiKey: string } }) => {
    state.keysUsed.push(ai.apiKey);
    if (state.aiFails) throw new Error('provider down');
    return { companyName: 'Northwind', jobTitle: 'Engineer', content: {}, coverLetter: {}, analysis: {} };
  },
}));
vi.mock('openai', () => ({
  default: class {
    constructor({ apiKey }: { apiKey: string }) {
      state.keysUsed.push(apiKey);
    }
    chat = {
      completions: {
        create: async () => ({
          choices: [{ message: { content: '{"score":80,"reason":"ok","isMatch":true,"missingCriticalSkills":[]}' } }],
        }),
      },
    };
  },
}));

import { POST as create } from './create/route';
import { POST as analyze } from './analyze-match/route';

function post(route: (req: Request) => Promise<Response>, userKey?: string) {
  const body = new FormData();
  body.set('resumeText', 'Engineer with five years of experience.');
  body.set('jobDescription', 'Company: Northwind\nEngineer');
  const headers: Record<string, string> = { 'x-save-history': 'false' };
  if (userKey) headers[AI_KEY_HEADER] = userKey;
  return route(new Request('http://localhost/api', { method: 'POST', body, headers }));
}

const EXHAUSTED = { generation_count: APP_CONFIG.LIMITS.FREE_LIMIT, generations_remaining: 0, credits: 0 };

beforeEach(() => {
  state.profile = { generation_count: 0, generations_remaining: 0, credits: 0 };
  state.keysUsed = [];
  state.aiFails = false;
  state.redis.clear();
  state.redisFails = false;
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'test-publishable-key');
  vi.stubEnv('SUPABASE_SECRET_KEY', 'test-service-key');
  vi.stubEnv('OPENAI_API_KEY', OPERATOR_KEY);
  vi.stubEnv('BILLING_MODE', 'hybrid');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe('hybrid mode', () => {
  it("runs on the user's key with no balance, and charges nothing", async () => {
    state.profile = { ...EXHAUSTED };
    expect((await post(create, USER_KEY)).status).toBe(200);
    expect((await post(analyze, USER_KEY)).status).toBe(200);
    expect(state.keysUsed).toEqual([USER_KEY, USER_KEY]);
    expect(state.profile).toEqual(EXHAUSTED);
  });

  it("works with the user's key when the operator has none", async () => {
    vi.stubEnv('OPENAI_API_KEY', '');
    expect((await post(create, USER_KEY)).status).toBe(200);
    expect((await post(create)).status).toBe(503);
  });

  it('allows exactly the free runs on the operator key, then refuses', async () => {
    for (let i = 0; i < APP_CONFIG.LIMITS.FREE_LIMIT; i++) {
      expect((await post(create)).status).toBe(200);
    }
    expect((await post(create)).status).toBe(403);
    expect((await post(analyze)).status).toBe(403);
    expect(state.keysUsed).toEqual(Array(APP_CONFIG.LIMITS.FREE_LIMIT).fill(OPERATOR_KEY));
  });

  it('uses the paid balance after the free runs', async () => {
    state.profile = { ...EXHAUSTED, generations_remaining: 2 };
    expect((await post(create)).status).toBe(200);
    expect(state.profile.generations_remaining).toBe(1);
  });

  it('refunds a failed run on the operator key', async () => {
    state.profile = { ...EXHAUSTED, generations_remaining: 2 };
    state.aiFails = true;
    expect((await post(create)).status).toBe(502);
    expect(state.profile).toEqual({ ...EXHAUSTED, generations_remaining: 2 });
  });
});

describe('daily cap on free requests', () => {
  beforeEach(() => {
    vi.stubEnv('KV_REST_API_URL', 'https://redis.example');
    vi.stubEnv('KV_REST_API_TOKEN', 'test-token');
    vi.stubEnv('FREE_DAILY_CAP', '2');
  });

  async function expectRefused(response: Response) {
    expect(response.status).toBe(429);
    expect(await response.json()).toMatchObject({ code: 'free_daily_cap' });
  }

  it('counts analyses and generations together, then refuses both without calling the AI or charging', async () => {
    expect((await post(analyze)).status).toBe(200);
    expect((await post(create)).status).toBe(200);
    await expectRefused(await post(create));
    await expectRefused(await post(analyze));
    expect(state.keysUsed).toHaveLength(2);
    expect(state.profile.generation_count).toBe(1);
  });

  it('starts again on the next UTC day', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2027-01-31T23:59:00Z') });
    await post(analyze);
    await post(analyze);
    const refused = await post(analyze);
    expect(refused.headers.get('Retry-After')).toBe('60');
    vi.setSystemTime(new Date('2027-02-01T00:00:00Z'));
    expect((await post(analyze)).status).toBe(200);
  });

  it('over the cap, uses the paid balance of a user who still has free runs', async () => {
    state.redis.set(`free:daily:${new Date().toISOString().slice(0, 10)}`, 2);
    state.profile.generations_remaining = 1;
    expect((await post(analyze)).status).toBe(200);
    expect((await post(create)).status).toBe(200);
    expect(state.profile.generations_remaining).toBe(0);
  });

  it("never counts paid requests or requests on the user's key", async () => {
    await post(create, USER_KEY);
    await post(analyze, USER_KEY);
    state.profile = { ...EXHAUSTED, credits: 1 };
    await post(analyze);
    await post(create);
    expect(state.keysUsed).toHaveLength(4);
    expect(state.redis.size).toBe(0);
  });

  it('still counts a request that fails, because the provider may have charged for it', async () => {
    state.aiFails = true;
    expect((await post(create)).status).toBe(502);
    expect([...state.redis.values()]).toEqual([1]);
  });

  it.each([
    ['Redis is down', () => { state.redisFails = true; }],
    ['Redis is not configured', () => vi.stubEnv('KV_REST_API_URL', '')],
    ['the cap is not a number', () => vi.stubEnv('FREE_DAILY_CAP', 'lots')],
    ['a hosted deployment has no cap', () => { vi.stubEnv('FREE_DAILY_CAP', ''); vi.stubEnv('HOSTED_MODE', 'true'); }],
  ])('refuses free requests when %s', async (_reason, setUp) => {
    setUp();
    await expectRefused(await post(create));
    await expectRefused(await post(analyze));
    expect(state.keysUsed).toEqual([]);
  });

  it('has no cap when self-hosted without one', async () => {
    vi.stubEnv('FREE_DAILY_CAP', '');
    for (let i = 0; i < 3; i++) expect((await post(analyze)).status).toBe(200);
  });
});

describe('existing modes', () => {
  it('credits charges and uses the operator key even when a user key is sent', async () => {
    vi.stubEnv('BILLING_MODE', 'credits');
    expect((await post(create, USER_KEY)).status).toBe(200);
    expect(state.keysUsed).toEqual([OPERATOR_KEY]);
    expect(state.profile.generation_count).toBe(1);
  });

  it('byok never uses the operator key or charges', async () => {
    vi.stubEnv('BILLING_MODE', 'byok');
    expect((await post(create)).status).toBe(401);
    expect((await post(create, USER_KEY)).status).toBe(200);
    expect(state.keysUsed).toEqual([USER_KEY]);
    expect(state.profile.generation_count).toBe(0);
  });
});
