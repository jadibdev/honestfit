import { describe, expect, it } from 'vitest';
import { auditAndScoreGeneration, extractClaimsMetrics, extractUrls, type GenerateResponse } from './integrity';

const baseResume = `
Mohamed Jadib
AI-Enabled Software Builder
jadibdev@gmail.com · jadibdev.github.io/open-source

PRODUCTS
Honestfit (honestfit.vercel.app)
- Built with Next.js, Supabase, Upstash Redis, TypeScript, Vitest.
G-worker (gworker.vercel.app)
- Gmail drafts only; Node, Postgres, Drizzle.

OPEN SOURCE
PostHog #138399
- Removes up to 10,000 listed people in concurrent chunks.
`;

function makeResponse(overrides: Partial<GenerateResponse> = {}): GenerateResponse {
    return {
        content: {
            profile: {
                firstName: 'Mohamed',
                lastName: 'Jadib',
                email: 'jadibdev@gmail.com',
            },
            experience: [
                {
                    role: 'Honestfit',
                    company: '',
                    bullets: ['Built with Next.js, Supabase, and TypeScript at honestfit.vercel.app.'],
                },
                {
                    role: 'G-worker',
                    company: '',
                    bullets: ['Draft-only Gmail assistant at gworker.vercel.app with Node and Postgres.'],
                },
            ],
            projects: [
                {
                    name: 'PostHog #138399',
                    description: 'Removes up to 10,000 listed people in concurrent chunks.',
                    url: 'jadibdev.github.io/open-source',
                },
            ],
        },
        coverLetter: {
            name: 'Mohamed Jadib',
            email: 'jadibdev@gmail.com',
            paragraphs: ['Test paragraph.'],
        },
        jobTitle: 'Applied AI Engineer',
        companyName: 'TestCo',
        analysis: {
            improvements: [],
            keywordsMatched: ['Next.js', 'TypeScript'],
            atsScore: 95,
            mapped_skills: [
                { skill: 'Next.js', location_in_resume: 'Products' },
                { skill: 'TypeScript', location_in_resume: 'Products' },
            ],
            gap_analysis: {
                missing_from_resume: ['Kubernetes', 'Go'],
                inferred_from_context: [],
            },
            honesty_warnings: [],
        },
        ...overrides,
    };
}

describe('extractUrls', () => {
    it('extracts live domains and skips email addresses', () => {
        expect(extractUrls(baseResume)).toEqual([
            'jadibdev.github.io/open-source',
            'honestfit.vercel.app',
            'gworker.vercel.app',
        ]);
    });
});

describe('extractClaimsMetrics', () => {
    it('extracts currencies, percentages, and comma-formatted counts', () => {
        expect(extractClaimsMetrics('Drove $340,000 pipeline, +45% conversion, 10,000 users')).toEqual([
            '$340,000',
            '45%',
            '10,000',
        ]);
    });
});

describe('auditAndScoreGeneration', () => {
    it('computes deterministic atsScore from grounded skills instead of trusting LLM score', () => {
        const result = auditAndScoreGeneration(makeResponse(), baseResume);
        // 2 grounded / (2 grounded + 2 missing) = 50% (overrides LLM's 95%)
        expect(result.analysis.atsScore).toBe(50);
        expect(result.analysis.honesty_warnings).toEqual([]);
    });

    it('flags inflated role titles not present in original resume', () => {
        const res = makeResponse();
        res.content.experience[0]!.role = 'Software Engineer';
        res.content.experience[0]!.company = 'Honestfit';
        const result = auditAndScoreGeneration(res, baseResume);
        expect(result.analysis.honesty_warnings).toContain(
            'Unverified role title "Software Engineer" (not found in original resume).'
        );
    });

    it('flags unverified metrics invented in generated bullets', () => {
        const res = makeResponse();
        res.content.experience[0]!.bullets.push('Improved latency by 73% and saved $250,000.');
        const result = auditAndScoreGeneration(res, baseResume);
        expect(result.analysis.honesty_warnings).toContain(
            'Unverified metric "73%" in generated bullets (not found in original resume).'
        );
        expect(result.analysis.honesty_warnings).toContain(
            'Unverified metric "$250,000" in generated bullets (not found in original resume).'
        );
    });

    it('flags dropped live URLs from source resume', () => {
        const res = makeResponse();
        res.content.experience[0]!.bullets = ['Built with Next.js and Supabase.'];
        const result = auditAndScoreGeneration(res, baseResume);
        expect(result.analysis.honesty_warnings).toContain(
            'Source link "honestfit.vercel.app" was omitted from the generated resume.'
        );
    });

    it('demotes ungrounded mapped skills to inferred and adjusts deterministic score', () => {
        const res = makeResponse();
        res.analysis.mapped_skills!.push({ skill: 'LangChain', location_in_resume: 'Products' });
        const result = auditAndScoreGeneration(res, baseResume);
        expect(result.analysis.mapped_skills!.map((s) => s.skill)).toEqual(['Next.js', 'TypeScript']);
        expect(result.analysis.gap_analysis!.inferred_from_context).toEqual(['LangChain']);
        // (2 matched + 1 * 0.5 inferred) / (2 + 1 + 2) = 2.5 / 5 = 50%
        expect(result.analysis.atsScore).toBe(50);
        expect(result.analysis.honesty_warnings).toContain(
            'Skill "LangChain" was listed as matched but not found in original resume; moved to inferred.'
        );
    });
});
