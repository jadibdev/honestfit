// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const getUser = vi.fn();
const getSession = vi.fn();
const headerValues = new Map<string, string>();
const single = vi.fn();

vi.mock('@/lib/supabase/server', () => ({
  createServerClient: async () => ({
    auth: { getUser, getSession },
    from: () => {
      const query = { select: () => query, eq: () => query, single };
      return query;
    },
  }),
}));

vi.mock('next/headers', () => ({
  headers: async () => ({ get: (name: string) => headerValues.get(name) ?? null }),
}));

class RedirectError extends Error {
  constructor(public url: string) {
    super(`redirect:${url}`);
  }
}
class NotFoundError extends Error {}

vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new RedirectError(url);
  },
  notFound: () => {
    throw new NotFoundError('not found');
  },
}));

vi.mock('@/components/DashboardClient', () => ({ default: () => null }));
vi.mock('@/components/credibility/CredibilityLayout', () => ({ CredibilityLayout: () => null }));
vi.mock('@/lib/dev-auth-server', () => ({ ensureDevAuthUser: async () => null }));

function signedOut() {
  getUser.mockResolvedValue({ data: { user: null }, error: null });
  // A forged or stale cookie still yields a "session"; the pages must not trust it.
  getSession.mockResolvedValue({ data: { session: { user: { id: 'forged' } } }, error: null });
}

beforeEach(() => {
  vi.resetModules();
  getUser.mockReset();
  getSession.mockReset();
  single.mockReset();
  headerValues.clear();
  vi.stubEnv('DEV_AUTH_BYPASS', '');
  vi.stubEnv('NEXT_PUBLIC_DEV_AUTH_BYPASS', '');
});

afterEach(() => {
  vi.unstubAllEnvs();
});

async function renderDashboard() {
  const { default: DashboardPage } = await import('../page');
  return DashboardPage();
}

describe('dashboard page auth', () => {
  it('redirects to /login when getUser() returns no user, even with a cookie session', async () => {
    signedOut();
    await expect(renderDashboard()).rejects.toMatchObject({ url: '/login' });
    expect(getUser).toHaveBeenCalled();
    expect(getSession).not.toHaveBeenCalled();
  });

  it('renders for a verified user', async () => {
    getUser.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null });
    await expect(renderDashboard()).resolves.toBeTruthy();
  });

  it('ignores x-e2e-bypass in production builds', async () => {
    signedOut();
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('VERCEL', '');
    vi.stubEnv('E2E_AUTH_BYPASS', 'true');
    headerValues.set('x-e2e-bypass', 'true');
    await expect(renderDashboard()).rejects.toMatchObject({ url: '/login' });
  });

  it('ignores x-e2e-bypass on Vercel', async () => {
    signedOut();
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('VERCEL', '1');
    vi.stubEnv('E2E_AUTH_BYPASS', 'true');
    headerValues.set('x-e2e-bypass', 'true');
    await expect(renderDashboard()).rejects.toMatchObject({ url: '/login' });
  });

  it('ignores x-e2e-bypass on a dev server not started for e2e', async () => {
    signedOut();
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('VERCEL', '');
    vi.stubEnv('E2E_AUTH_BYPASS', '');
    headerValues.set('x-e2e-bypass', 'true');
    await expect(renderDashboard()).rejects.toMatchObject({ url: '/login' });
  });

  it('honors x-e2e-bypass on the local Playwright dev server', async () => {
    signedOut();
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('VERCEL', '');
    vi.stubEnv('E2E_AUTH_BYPASS', 'true');
    headerValues.set('x-e2e-bypass', 'true');
    await expect(renderDashboard()).resolves.toBeTruthy();
  });
});

describe('application details page auth', () => {
  async function renderDetails() {
    const { default: Page } = await import('../applications/[id]/page');
    return Page({ params: Promise.resolve({ id: 'app-1' }) });
  }

  it('redirects to /login when getUser() returns no user, even with a cookie session', async () => {
    signedOut();
    await expect(renderDetails()).rejects.toMatchObject({ url: '/login' });
    expect(getSession).not.toHaveBeenCalled();
  });

  it('loads the application for the verified user', async () => {
    getUser.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null });
    single
      .mockResolvedValueOnce({
        data: {
          resume_content: '{}',
          cover_letter_content: null,
          job_title: 'Engineer',
          company_name: 'Acme',
          original_resume_text: '',
          analysis_data: null,
        },
        error: null,
      })
      .mockResolvedValueOnce({ data: null, error: null });
    await expect(renderDetails()).resolves.toBeTruthy();
  });
});
