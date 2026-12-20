import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

const mocks = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock('next/navigation', () => {
  const router = { push: mocks.push, replace: vi.fn(), refresh: vi.fn() };
  const params = new URLSearchParams();
  return { useRouter: () => router, useSearchParams: () => params, usePathname: () => '/dashboard' };
});
vi.mock('@/lib/dev-auth-client', () => ({ ensureClientSession: async () => ({ id: 'user-1' }) }));
vi.mock('@/lib/supabase/client', () => {
  const past = { id: 'a1', job_title: 'Dev', company_name: 'Acme', created_at: '2026-12-01', original_resume_text: 'My resume' };
  const query = {
    select: () => query,
    eq: () => query,
    single: async () => ({ data: { generation_count: 0 } }),
    order: async () => ({ data: [past], error: null }),
  };
  const client = { from: () => query, auth: { signOut: vi.fn() } };
  return { createClient: () => client };
});

import DashboardClient from './DashboardClient';

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  mocks.push.mockReset();
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ modelCount: 5 })));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('asks for a missing key on the page and keeps the pasted job description', async () => {
  render(<DashboardClient />);
  const job = document.getElementById('job-description-textarea') as HTMLTextAreaElement;
  fireEvent.change(job, { target: { value: 'A job' } });

  const generate = screen.getByRole('button', { name: /generate documents/i }) as HTMLButtonElement;
  await waitFor(() => expect(generate.disabled).toBe(false));
  fireEvent.click(generate);

  const key = screen.getByLabelText('API key');
  await waitFor(() => expect(document.activeElement).toBe(key));
  expect(mocks.push).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();

  fireEvent.change(key, { target: { value: 'sk-test-key' } });
  fireEvent.click(screen.getByRole('button', { name: /test and save/i }));
  expect(await screen.findByText(/Key works/)).toBeTruthy();
  expect(job.value).toBe('A job');
});

it('does not show the key form when this browser has a key', async () => {
  window.localStorage.setItem('honestfit.ai-settings.v1', JSON.stringify({ apiKey: 'sk-test-key' }));
  render(<DashboardClient />);
  await screen.findByText('Dev');
  expect(screen.queryByLabelText('API key')).toBeNull();
});
