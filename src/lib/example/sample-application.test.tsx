import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { GenerateResponseSchema } from '@/lib/schemas';
import { ResultsStack } from '@/components/credibility/ResultsStack';
import { SAMPLE_APPLICATION, SAMPLE_JOB_DESCRIPTION, SAMPLE_ORIGINAL_RESUME } from './sample-application';

describe('example fixture', () => {
  it('has the same shape as a real generation response', () => {
    const parsed = GenerateResponseSchema.safeParse(SAMPLE_APPLICATION);
    expect(parsed.success, JSON.stringify(parsed.error?.issues)).toBe(true);
  });

  it('includes the parts the example page shows', () => {
    const { analysis, coverLetter, content } = SAMPLE_APPLICATION;
    expect(content.experience.length).toBeGreaterThan(0);
    expect(coverLetter.paragraphs.length).toBeGreaterThanOrEqual(3);
    expect(analysis.honesty_warnings?.length).toBeGreaterThan(0);
    expect(analysis.phrase_changes?.length).toBeGreaterThan(0);
    expect(analysis.gap_analysis?.missing_from_resume.length).toBeGreaterThan(0);
    expect(SAMPLE_JOB_DESCRIPTION).toContain(SAMPLE_APPLICATION.companyName);
  });

  it('uses only reserved contact details for the fictional candidate', () => {
    const text = JSON.stringify(SAMPLE_APPLICATION) + SAMPLE_ORIGINAL_RESUME;
    const emails = text.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) ?? [];
    for (const email of emails) expect(email).toMatch(/@example\.com$/);
    const phones = text.match(/\(\d{3}\) \d{3}-\d{4}/g) ?? [];
    for (const phone of phones) expect(phone).toMatch(/^\(555\) 01\d-/);
  });

  it('never claims skills the original resume lacks', () => {
    // The job asks for these; the sample resume must not list them as skills.
    for (const missing of ['GraphQL', 'AWS']) {
      expect(SAMPLE_APPLICATION.content.skills).not.toContain(missing);
      expect(SAMPLE_ORIGINAL_RESUME).not.toContain(missing);
    }
  });
});

describe('ResultsStack honesty check', () => {
  it('shows the honesty warnings', () => {
    render(<ResultsStack application={SAMPLE_APPLICATION} />);
    const card = screen.getByTestId('honesty-warnings');
    for (const warning of SAMPLE_APPLICATION.analysis.honesty_warnings ?? []) {
      expect(within(card).getByText(warning)).toBeTruthy();
    }
  });

  it('hides the card when there are no warnings', () => {
    const clean = { ...SAMPLE_APPLICATION, analysis: { ...SAMPLE_APPLICATION.analysis, honesty_warnings: [] } };
    render(<ResultsStack application={clean} />);
    expect(screen.queryByTestId('honesty-warnings')).toBeNull();
  });
});
