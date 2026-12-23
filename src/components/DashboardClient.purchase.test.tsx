import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';

const { router, confirmPurchase } = vi.hoisted(() => ({
  router: { push: vi.fn(), replace: vi.fn(), refresh: vi.fn() },
  confirmPurchase: vi.fn(),
}));

vi.mock('next/navigation', () => {
  const params = new URLSearchParams('success=true&pack=pack_250&session_id=cs_1');
  return { useRouter: () => router, useSearchParams: () => params, usePathname: () => '/dashboard' };
});
vi.mock('@/lib/confirm-purchase', () => ({ confirmPurchase }));
vi.mock('@/lib/dev-auth-client', () => ({ ensureClientSession: async () => ({ id: 'user-1' }) }));
vi.mock('@/lib/supabase/client', () => {
  const query = {
    select: () => query,
    eq: () => query,
    // Applications left from an earlier pack: a balance alone doesn't prove this purchase.
    single: async () => ({ data: { generation_count: 10, generations_remaining: 40 } }),
    order: async () => ({ data: [], error: null }),
  };
  const client = { from: () => query, auth: { signOut: vi.fn() } };
  return { createClient: () => client };
});

import DashboardClient from './DashboardClient';

beforeEach(() => {
  router.replace.mockClear();
  confirmPurchase.mockReset();
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({}, { status: 503 })));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('says the payment succeeded once the purchase is confirmed', async () => {
  confirmPurchase.mockResolvedValue(true);
  render(<DashboardClient />);
  await screen.findByText('Payment Successful!');
  expect(confirmPurchase).toHaveBeenCalledTimes(1);
  expect(confirmPurchase).toHaveBeenCalledWith(expect.anything(), 'cs_1');
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/dashboard'));
});

it("doesn't claim success when the purchase can't be confirmed", async () => {
  confirmPurchase.mockResolvedValue(false);
  render(<DashboardClient />);
  await screen.findByText('Still confirming your purchase');
  expect(screen.queryByText('Payment Successful!')).toBeNull();
});
