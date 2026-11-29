import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const limit = vi.fn();
const select = vi.fn(() => ({ limit }));
const from = vi.fn(() => ({ select }));

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({ from })),
}));

import { GET } from './route';

const call = (auth?: string) =>
  GET(new Request('http://localhost/api/cron/keep-alive', auth ? { headers: { authorization: auth } } : {}));

describe('GET /api/cron/keep-alive', () => {
  beforeEach(() => {
    vi.stubEnv('CRON_SECRET', 'test-cron-secret');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('SUPABASE_SECRET_KEY', 'test-service-key');
    limit.mockReset();
    from.mockClear();
    select.mockClear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('returns 503 without CRON_SECRET (fails closed)', async () => {
    vi.stubEnv('CRON_SECRET', '');
    const res = await call('Bearer test-cron-secret');
    expect(res.status).toBe(503);
    expect(from).not.toHaveBeenCalled();
  });

  it('rejects a missing or wrong secret', async () => {
    expect((await call()).status).toBe(401);
    expect((await call('Bearer wrong')).status).toBe(401);
    expect(from).not.toHaveBeenCalled();
  });

  it('runs a head-only read and returns no data', async () => {
    limit.mockResolvedValue({ error: null });
    const res = await call('Bearer test-cron-secret');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(from).toHaveBeenCalledWith('profiles');
    expect(select).toHaveBeenCalledWith('id', { head: true });
  });

  it('returns 502 without details when the query fails', async () => {
    limit.mockResolvedValue({ error: { code: 'PGRST000', message: 'secret detail' } });
    const res = await call('Bearer test-cron-secret');
    expect(res.status).toBe(502);
    expect(JSON.stringify(await res.json())).not.toContain('secret detail');
  });
});
