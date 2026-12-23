import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { confirmPurchase } from './confirm-purchase';

const lookup = vi.fn();

/** Supabase client whose purchases lookup answers with `lookup()`. */
function client() {
  const eq = vi.fn();
  const query = { select: () => query, eq: (...args: unknown[]) => (eq(...args), query), abortSignal: () => query, maybeSingle: lookup };
  return { supabase: { from: () => query } as unknown as SupabaseClient, eq };
}

beforeEach(() => {
  vi.useFakeTimers();
  // AbortSignal.timeout ignores fake timers, so rebuild it on setTimeout.
  vi.spyOn(AbortSignal, 'timeout').mockImplementation((ms) => {
    const controller = new AbortController();
    setTimeout(() => controller.abort(), ms);
    return controller.signal;
  });
  vi.spyOn(console, 'error').mockImplementation(() => {});
  lookup.mockReset().mockResolvedValue({ data: null });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('confirms when the server says the purchase is credited', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ success: true })));
  expect(await confirmPurchase(client().supabase, 'cs_1')).toBe(true);
  expect(lookup).not.toHaveBeenCalled();
});

it('looks up this purchase when the server never answers', async () => {
  vi.stubGlobal('fetch', vi.fn((_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
    init.signal?.addEventListener('abort', () => reject(new Error('timed out')));
  })));
  lookup.mockResolvedValue({ data: { id: 'p1' } });
  const { supabase, eq } = client();
  const result = confirmPurchase(supabase, 'cs_1');
  await vi.advanceTimersByTimeAsync(10_000);
  expect(await result).toBe(true);
  expect(eq).toHaveBeenCalledWith('stripe_session_id', 'cs_1');
});

it('waits for the webhook when the server refuses', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({}, { status: 503 })));
  lookup.mockResolvedValueOnce({ data: null }).mockResolvedValue({ data: { id: 'p1' } });
  const result = confirmPurchase(client().supabase, 'cs_1');
  await vi.advanceTimersByTimeAsync(2_000);
  expect(await result).toBe(true);
});

it('gives up instead of claiming success when the purchase never shows up', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({}, { status: 503 })));
  const result = confirmPurchase(client().supabase, 'cs_1');
  await vi.advanceTimersByTimeAsync(20_000);
  expect(await result).toBe(false);
});
