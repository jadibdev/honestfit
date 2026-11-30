import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET } from './route';

const call = (auth?: string) =>
  GET(new Request('http://localhost/api/monitoring/test-error', auth ? { headers: { authorization: auth } } : {}));

describe('GET /api/monitoring/test-error', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('is a 404 without CRON_SECRET, or with a missing or wrong secret', async () => {
    vi.stubEnv('CRON_SECRET', '');
    expect((await call('Bearer anything')).status).toBe(404);
    vi.stubEnv('CRON_SECRET', 'test-cron-secret');
    expect((await call()).status).toBe(404);
    expect((await call('Bearer wrong')).status).toBe(404);
  });

  it('throws the test error for the right secret', async () => {
    vi.stubEnv('CRON_SECRET', 'test-cron-secret');
    await expect(call('Bearer test-cron-secret')).rejects.toThrow('monitoring test error');
  });
});
