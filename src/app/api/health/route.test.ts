import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const abortSignal = vi.fn();
const limit = vi.fn(() => ({ abortSignal }));
const select = vi.fn(() => ({ limit }));
const from = vi.fn(() => ({ select }));

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({ from })),
}));

import { GET } from './route';

describe('GET /api/health', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('SUPABASE_SECRET_KEY', 'test-service-key');
    abortSignal.mockReset();
    from.mockClear();
    select.mockClear();
    limit.mockClear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('returns 503 without touching the database when Supabase is not configured', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('SUPABASE_URL', '');
    const res = await GET();
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ ok: false });
    expect(from).not.toHaveBeenCalled();
  });

  it('runs a head-only read and returns only ok: true', async () => {
    abortSignal.mockResolvedValue({ error: null });
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(from).toHaveBeenCalledWith('profiles');
    expect(select).toHaveBeenCalledWith('id', { head: true });
    expect(limit).toHaveBeenCalledWith(1);
  });

  it('returns 503 without details when the query fails', async () => {
    abortSignal.mockResolvedValue({ error: { code: 'PGRST000', message: 'secret detail' } });
    const res = await GET();
    expect(res.status).toBe(503);
    const body = JSON.stringify(await res.json());
    expect(body).toBe('{"ok":false}');
    expect(body).not.toContain('secret detail');
  });

  it('returns 503 without details when the client throws (timeout, network)', async () => {
    abortSignal.mockRejectedValue(new Error('connect ECONNREFUSED https://example.supabase.co test-service-key'));
    const res = await GET();
    expect(res.status).toBe(503);
    const body = JSON.stringify(await res.json());
    expect(body).toBe('{"ok":false}');
    expect(body).not.toContain('test-service-key');
  });
});
