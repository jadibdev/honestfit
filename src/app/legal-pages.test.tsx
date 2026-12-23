import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import PrivacyPage from './privacy/page';
import TermsPage from './terms/page';

vi.mock('@/components/HeaderAuthButtons', () => ({ default: () => null }));

function text(Page: () => React.ReactElement, mode: string) {
  vi.stubEnv('BILLING_MODE', mode);
  return (render(<Page />).container.textContent ?? '').replace(/\s+/g, ' ');
}

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe('terms', () => {
  it('byok sells nothing', () => {
    const terms = text(TermsPage, 'byok');
    expect(terms).toContain('free of charge');
    expect(terms).not.toMatch(/refund|Stripe|\$5/i);
  });

  it.each(['credits', 'hybrid'])('%s states the pack and the refund rule', (mode) => {
    const terms = text(TermsPage, mode);
    expect(terms).toContain('250 applications for $5 (US dollars), paid once');
    expect(terms).toContain('within 14 days of buying a pack if you have used fewer than 10');
    expect(terms).not.toMatch(/free of charge|portfolio project/);
    expect(terms.includes('Your own API key')).toBe(mode === 'hybrid');
  });

  it('names the operator when one is set', () => {
    expect(text(TermsPage, 'hybrid')).toContain('run by the project’s maintainer.');
    cleanup();
    vi.stubEnv('OPERATOR_NAME', 'Example, Inc');
    expect(text(TermsPage, 'hybrid')).toContain('run by Example, Inc.');
  });
});

describe('privacy', () => {
  it('byok says the key is yours and mentions no payments', () => {
    const privacy = text(PrivacyPage, 'byok');
    expect(privacy).toContain('You bring your own key');
    expect(privacy).not.toContain('Stripe');
  });

  it.each(['credits', 'hybrid'])("%s says resumes go to OpenAI on the site's key and Stripe takes payment", (mode) => {
    const privacy = text(PrivacyPage, mode);
    expect(privacy).toContain("sends your resume and the job description to OpenAI, using Honestfit's own API key");
    expect(privacy).toContain('Stripe handles payments');
    expect(privacy).not.toContain('not a commercial service');
    expect(privacy.includes('own key (OpenAI')).toBe(mode === 'hybrid');
  });
});
