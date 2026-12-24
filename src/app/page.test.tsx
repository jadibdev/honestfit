import { cleanup, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import LandingPage from './page';

vi.mock('@/components/HeaderAuthButtons', () => ({ default: () => null }));

function renderLanding(mode: string) {
  vi.stubEnv('BILLING_MODE', mode);
  return render(<LandingPage />);
}

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe('LandingPage messaging by billing mode', () => {
  it('hybrid mode leads with outcome, honesty, and one-time pricing, keeping open-source and BYOK in the footer', () => {
    const view = renderLanding('hybrid');
    const nav = view.container.querySelector('nav')!;
    const main = view.container.querySelector('main')!;
    const footer = view.container.querySelector('footer')!;

    expect(within(main).getByRole('heading', { level: 1 }).textContent).toMatch(
      /Tailor your resume to every job in 60 seconds.*without inventing experience.*subscription/i
    );
    expect(within(main).getAllByRole('link', { name: /Tailor my resume free/i })[0]?.getAttribute('href')).toBe(
      '/login'
    );
    expect(within(main).getByText(/No monthly subscriptions/i)).toBeTruthy();
    expect(within(main).getByText(/250-Application Pack/i)).toBeTruthy();
    expect(within(main).getByText('$5')).toBeTruthy();
    expect(within(main).getByRole('button', { name: 'Get 250 applications for $5' })).toBeTruthy();

    // Open-source and BYOK details stay de-prioritized in the footer, not the nav or main funnel.
    expect(nav.textContent).not.toMatch(/GitHub|Open source|API key/i);
    expect(main.textContent).not.toMatch(/Open source|\bMIT\b|API key|Supabase|self-host/i);
    expect(footer.textContent).toMatch(/MIT license/i);
    expect(footer.textContent).toMatch(/API key/i);
  });

  it('credits mode shows pricing without mentioning an own-key option', () => {
    const view = renderLanding('credits');
    const footer = view.container.querySelector('footer')!;

    expect(view.getByText(/No monthly subscriptions/i)).toBeTruthy();
    expect(footer.textContent).not.toMatch(/API key/i);
  });

  it('byok mode hides pack pricing and keeps the own-key CTA', () => {
    const view = renderLanding('byok');
    const main = view.container.querySelector('main')!;

    expect(within(main).getByRole('heading', { level: 1 }).textContent).not.toMatch(/subscription/i);
    expect(within(main).getAllByRole('link', { name: /Try it with your key/i })[0]?.getAttribute('href')).toBe(
      '/login'
    );
    expect(main.textContent).not.toMatch(/250-Application Pack|No monthly subscriptions/i);
  });
});
