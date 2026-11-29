import Link from 'next/link';
import Logo from '@/components/Logo';
import HeaderAuthButtons from '@/components/HeaderAuthButtons';
import { SITE } from '@/lib/site';

const H2 = 'text-2xl font-bold text-slate-800 mt-8 mb-4';
const UL = 'list-disc pl-5 mt-4 space-y-2 text-slate-600';

export default function PrivacyPage() {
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
                    <p className="text-slate-600 mb-6">Last updated: November 26, 2026</p>

                    <p>
                        This is an open-source project. This page describes the public demo deployment. If you run your own copy,
                        you are the operator and these statements apply to your deployment only as far as you keep the same setup.
                        The demo is a portfolio project, not a commercial service. Please don&apos;t upload anything you aren&apos;t
                        comfortable storing on a hobby deployment.
                    </p>

                    <h2 className={H2}>Your AI API key</h2>
                    <ul className={UL}>
                        <li>You bring your own key (OpenAI or an OpenAI-compatible provider). It is stored only in your browser
                            (localStorage if you choose &quot;Remember on this device&quot;, otherwise sessionStorage).</li>
                        <li>It is sent with each generation request, used for that request only, and is never written to the database or to logs.
                            Error reports are scrubbed of it.</li>
                        <li>Your resume and the job description are sent to the AI provider you configured, under that provider&apos;s terms.</li>
                    </ul>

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
                        <li>Supabase (sign-in and database), Vercel (hosting and request logs), Upstash (rate limiting).</li>
                        <li>Google or LinkedIn, if you sign in with them.</li>
                        <li>Error reporting (PostHog or Sentry) and product analytics (PostHog) only when the operator has configured them. Error reports never include your AI key or your resume and job text.</li>
                    </ul>

                    <h2 className={H2}>Deleting your data</h2>
                    <p>
                        In <Link href="/dashboard/settings#privacy" className="text-primary hover:underline">Settings</Link> you can delete
                        all saved applications, or delete your account together with all of its data. Deletion is immediate and cannot be undone.
                        Removing your API key from the browser is also in Settings.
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
