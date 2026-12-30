import Link from 'next/link';
import Logo from '@/components/Logo';
import HeaderAuthButtons from '@/components/HeaderAuthButtons';
import { getBillingMode } from '@/lib/billing-mode';
import { SITE } from '@/lib/site';

const H2 = 'text-2xl font-bold text-slate-800 mt-8 mb-4';
const UL = 'list-disc pl-5 mt-4 space-y-2 text-slate-600';

const OPENAI_DATA_URL = 'https://developers.openai.com/api/docs/guides/your-data';

export default function PrivacyPage() {
    const mode = getBillingMode();
    const paid = mode !== 'byok';

    return (
        <div className="min-h-screen bg-white">
            <nav className="border-b border-slate-200">
                <div className="container mx-auto px-4 h-16 flex items-center justify-between">
                    <Link href="/">
                        <Logo />
                    </Link>
                    <HeaderAuthButtons />
                </div>
            </nav>

            <div className="container mx-auto px-4 py-12 max-w-3xl">
                <h1 className="text-4xl font-bold text-slate-900 mb-8">Privacy</h1>
                <div className="prose prose-slate max-w-none">
                    <p className="text-slate-600 mb-6">Last updated: {paid ? 'December 23, 2026' : 'November 26, 2026'}</p>

                    <p>
                        This is an open-source project. This page describes the {paid ? 'hosted version' : 'public demo deployment'}. If you run your own copy,
                        you are the operator and these statements apply to your deployment only as far as you keep the same setup.
                        {!paid && (
                            <>
                                The demo is a portfolio project, not a commercial service. Please don&apos;t upload anything you aren&apos;t
                                comfortable storing on a hobby deployment.
                            </>
                        )}
                    </p>

                    {paid && (
                        <>
                            <h2 className={H2}>Your resume and OpenAI</h2>
                            <ul className={UL}>
                                <li>To write your documents, {SITE.name} sends your resume and the job description to OpenAI, using {SITE.name}&apos;s
                                    own API key. This applies to free and paid applications.</li>
                                <li>OpenAI says it doesn&apos;t train its models on data sent this way unless the account owner opts in, and that it
                                    normally keeps the data for up to 30 days to check for abuse. See{' '}
                                    <a href={OPENAI_DATA_URL} className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">OpenAI&apos;s data page</a>.</li>
                            </ul>

                            <h2 className={H2}>Payments</h2>
                            <ul className={UL}>
                                <li>Stripe handles payments. You enter your card details on Stripe&apos;s page, and {SITE.name} never sees or stores
                                    your card number.</li>
                                <li>{SITE.name} stores the payment&apos;s Stripe reference, the amount and date, your Stripe customer ID, and how many
                                    applications you have used and have left.</li>
                                <li>Stripe keeps its own payment records under{' '}
                                    <a href="https://stripe.com/privacy" className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">its privacy policy</a>.</li>
                            </ul>
                        </>
                    )}

                    {mode !== 'credits' && (
                        <>
                            <h2 className={H2}>{paid ? 'If you use your own API key' : 'Your AI API key'}</h2>
                            <ul className={UL}>
                                <li>{paid ? 'You can use' : 'You bring'} your own key (OpenAI or an OpenAI-compatible provider). It is stored only in your browser
                                    (localStorage if you choose &quot;Remember on this device&quot;, otherwise sessionStorage).</li>
                                <li>It is sent with each generation request, used for that request only, and is never written to the database or to logs.
                                    Error reports are scrubbed of it.</li>
                                <li>Your resume and the job description are sent to the AI provider you configured, under that provider&apos;s terms.</li>
                            </ul>
                        </>
                    )}

                    <h2 className={H2}>What is stored</h2>
                    <ul className={UL}>
                        <li><strong>Account:</strong> your email address, name and avatar from Google or LinkedIn sign-in.</li>
                        <li><strong>History (optional):</strong> for each generation, the job description, your resume text and the generated
                            resume, cover letter and analysis. Turn off &quot;Save history&quot; in Settings and results are shown once and never stored.</li>
                        <li><strong>Support messages</strong> you send through the contact form.</li>
                        <li><strong>Rate limiting:</strong> your IP address and user ID are used as short-lived counters in Redis to stop abuse.</li>
                    </ul>

                    <h2 className={H2}>Services involved</h2>
                    <ul className={UL}>
                        <li>Supabase (sign-in and database), Vercel (hosting and request logs), Upstash (rate limiting){paid && ', OpenAI (writing your documents), Stripe (payments)'}.</li>
                        <li>Google or LinkedIn, if you sign in with them.</li>
                        <li>Error reporting (PostHog or Sentry) and product analytics including session replay (PostHog) only when the operator has configured them. Password and API key fields are masked in replays, and error reports never include your AI key or your resume and job text.</li>
                    </ul>

                    <h2 className={H2}>Deleting your data</h2>
                    <p>
                        In <Link href="/dashboard/settings#privacy" className="text-primary hover:underline">Settings</Link> you can delete
                        all saved applications, or delete your account together with all of its data. Deletion is immediate and cannot be undone.
                        {mode !== 'credits' && 'Removing your API key from the browser is also in Settings. '}
                        {paid && 'Deleting your account also deletes any applications you have left. Records already held by Stripe or OpenAI are not deleted by this.'}
                    </p>

                    <h2 className={H2}>Contact</h2>
                    <p>
                        For questions, use the <Link href="/contact" className="text-primary hover:underline">contact page</Link> or
                        open an issue on the project&apos;s{' '}
                        <a href={SITE.issuesUrl} className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">GitHub repository</a>.
                    </p>
                </div>
            </div>
        </div>
    );
}
