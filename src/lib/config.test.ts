import { afterEach, describe, expect, it, vi } from 'vitest';

async function freeLimit(value: string) {
  vi.resetModules();
  vi.stubEnv('FREE_GENERATIONS', value);
  return (await import('./config')).APP_CONFIG.LIMITS.FREE_LIMIT;
}

afterEach(() => vi.unstubAllEnvs());

describe('FREE_GENERATIONS', () => {
  it('sets the free allowance, including none', async () => {
    expect(await freeLimit('5')).toBe(5);
    expect(await freeLimit('0')).toBe(0);
  });

  it('falls back to 10 when empty or invalid', async () => {
    for (const value of ['', ' ', '-1', '2.5', 'many']) expect(await freeLimit(value)).toBe(10);
  });
});
