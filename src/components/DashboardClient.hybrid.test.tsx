import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

const state = vi.hoisted(() => {
  process.env.NEXT_PUBLIC_BILLING_MODE = 'hybrid'; // read when the component module loads
  return { profile: { generation_count: 0, generations_remaining: 0 } };
});

vi.mock('next/navigation', () => {
  const router = { push: vi.fn(), replace: vi.fn(), refresh: vi.fn() };
  const params = new URLSearchParams();
  return { useRouter: () => router, useSearchParams: () => params, usePathname: () => '/dashboard' };
});
vi.mock('@/lib/dev-auth-client', () => ({ ensureClientSession: async () => ({ id: 'user-1' }) }));
vi.mock('@/lib/supabase/client', () => {
  const past = { id: 'a1', job_title: 'Dev', company_name: 'Acme', created_at: '2026-12-01', original_resume_text: 'My resume' };
  const query = {
    select: () => query,
    eq: () => query,
    single: async () => ({ data: state.profile }),
    order: async () => ({ data: [past], error: null }),
  };
  const client = { from: () => query, auth: { signOut: vi.fn() } };
  return { createClient: () => client };
});

import { APP_CONFIG } from '@/lib/config';
import DashboardClient from './DashboardClient';

const FREE = APP_CONFIG.LIMITS.FREE_LIMIT;
const OWN_KEY_BUTTON = { name: /use your own api key/i };

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  state.profile = { generation_count: 0, generations_remaining: 0 };
  Element.prototype.scrollIntoView = vi.fn();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.stubGlobal('alert', vi.fn());
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'Used up for today.', code: 'free_daily_cap' }, { status: 429 })));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Waits for the balance to load, then pastes a job and generates. */
async function generate(freeLeft: number) {
  render(<DashboardClient />);
  await screen.findByText(`${freeLeft}/${FREE} left`);
  const job = document.getElementById('job-description-textarea') as HTMLTextAreaElement;
  fireEvent.change(job, { target: { value: 'A job' } });
  const button = screen.getByRole('button', { name: /generate documents/i }) as HTMLButtonElement;
  await waitFor(() => expect(button.disabled).toBe(false));
  fireEvent.click(button);
  return job;
}

it('uses a free run without asking for a key', async () => {
  await generate(FREE);
  await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/analyze-match', expect.anything()));
  expect(screen.queryByLabelText('API key')).toBeNull();
});

it('offers both choices when nothing is left, and keeps the job when the user picks their own key', async () => {
  state.profile.generation_count = FREE;
  const job = await generate(0);

  await screen.findByRole('button', { name: /buy for/i });
  expect(fetch).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', OWN_KEY_BUTTON));

  await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('API key')));
  expect(job.value).toBe('A job');
});

it('explains the daily cap and offers both choices instead of an error', async () => {
  await generate(FREE);
  expect((await screen.findByRole('alert')).textContent).toBe('Used up for today.');
  expect(screen.getByRole('button', { name: /buy for/i })).toBeTruthy();
  expect(screen.getByRole('button', OWN_KEY_BUTTON)).toBeTruthy();
  expect(alert).not.toHaveBeenCalled();
});

it("runs on the user's key when nothing is left, and says the balance isn't touched", async () => {
  window.localStorage.setItem('honestfit.ai-settings.v1', JSON.stringify({ apiKey: 'sk-test-key' }));
  state.profile.generation_count = FREE;
  vi.mocked(fetch).mockResolvedValue(Response.json({ error: 'nope' }, { status: 502 }));
  await generate(0);
  await waitFor(() => expect(fetch).toHaveBeenCalled());
  expect(screen.getByText(/balance isn't touched/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: /buy for/i })).toBeNull();
});
