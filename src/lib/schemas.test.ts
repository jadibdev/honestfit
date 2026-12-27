import { describe, expect, it } from 'vitest';
import { ResumeDataSchema } from './schemas';

describe('ResumeDataSchema additionalSections', () => {
  it('remains backwards-compatible when additionalSections is omitted', () => {
    const parsed = ResumeDataSchema.safeParse({
      profile: { firstName: 'Jordan', lastName: 'Ellis', email: 'jordan@example.com' },
      experience: [
        { role: 'Frontend Developer', company: 'Tidewell', bullets: ['Built UI components'] },
      ],
    });
    expect(parsed.success).toBe(true);
  });

  it('preserves multi-section non-traditional resumes with subtitles, notes, and items', () => {
    const parsed = ResumeDataSchema.safeParse({
      profile: { firstName: 'Mohamed', lastName: 'Jadib', email: 'jadibdev@example.com' },
      experience: [
        { role: 'Builder', company: 'Honestfit', bullets: ['Built resume tailoring app'] },
      ],
      projects: [
        { name: 'PostHog #138399', description: 'Merged Nov 2026', bullets: ['Added RPC'] },
      ],
      additionalSections: [
        {
          title: 'How I Work',
          items: [
            {
              heading: 'Multi-model AI workflow',
              text: 'Uses multiple models and deterministic tests before submitting PRs.',
            },
          ],
        },
        {
          title: 'Earlier Projects',
          subtitle: 'Late 2025 – Mid 2026',
          note: 'Four AI products built from idea to working implementation.',
          items: [
            { heading: 'HireProof', text: 'Resume optimization with honesty checks.' },
            { heading: 'PlainTextOps', text: 'AI email workers for Google Workspace.' },
          ],
        },
      ],
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.additionalSections).toHaveLength(2);
      expect(parsed.data.additionalSections?.[1]?.subtitle).toBe('Late 2025 – Mid 2026');
      expect(parsed.data.additionalSections?.[1]?.items).toHaveLength(2);
    }
  });
});
