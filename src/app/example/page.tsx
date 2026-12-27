import type { Metadata } from 'next';
import Link from 'next/link';
import { CredibilityLayout } from '@/components/credibility/CredibilityLayout';
import { SAMPLE_APPLICATION, SAMPLE_JOB_DESCRIPTION, SAMPLE_ORIGINAL_RESUME } from '@/lib/example/sample-application';
import { getBillingMode } from '@/lib/billing-mode';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
    title: 'Example result',
    description: `A sample ${SITE.name} result: tailored resume, cover letter, match analysis, side-by-side diffs, and honesty warnings for a fictional candidate. No sign-in required.`,
};

/**
 * Public, static demo of a generation result. Rendered from a fixture through
 * the same components as a saved application, so it needs no login, no key
 * and no database.
 */
export default function ExamplePage() {
    const isByok = getBillingMode() === 'byok';
    return (
        <div>
            <div className="bg-emerald-50 border-b border-emerald-200 px-4 py-3 text-sm text-emerald-900">
                <div className="max-w-[1600px] mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                    <p>
                        <strong>Example result.</strong> Jordan Ellis and Brightwater Labs are fictional. This is a sample result written
                        for this demo, not a live run, so nothing is sent to an AI provider.
                    </p>
                    <div className="flex gap-4 shrink-0">
                        <Link href="/login" className="font-semibold underline">{isByok ? 'Try it with your own key' : 'Tailor my resume free'}</Link>
                        {isByok && (
                            <a href={SITE.repoUrl} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                                Source on GitHub
                            </a>
                        )}
                    </div>
                </div>
                <details className="max-w-[1600px] mx-auto mt-2">
                    <summary className="cursor-pointer font-medium">See the inputs: original resume and job description</summary>
                    <div className="mt-3 grid gap-4 md:grid-cols-2">
                        <section>
                            <h2 className="text-xs font-bold uppercase text-emerald-800 mb-1">Original resume</h2>
                            <pre className="whitespace-pre-wrap rounded-lg bg-white border border-emerald-200 p-3 text-xs text-slate-700 max-h-80 overflow-y-auto">
                                {SAMPLE_ORIGINAL_RESUME}
                            </pre>
                        </section>
                        <section>
                            <h2 className="text-xs font-bold uppercase text-emerald-800 mb-1">Job description</h2>
                            <pre className="whitespace-pre-wrap rounded-lg bg-white border border-emerald-200 p-3 text-xs text-slate-700 max-h-80 overflow-y-auto">
                                {SAMPLE_JOB_DESCRIPTION}
                            </pre>
                        </section>
                    </div>
                </details>
            </div>
            <CredibilityLayout application={SAMPLE_APPLICATION} applicationId="example" isPaidUser backHref="/" />
        </div>
    );
}
