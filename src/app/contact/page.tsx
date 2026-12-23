import type { Metadata } from 'next';
import Link from 'next/link';
import Logo from '@/components/Logo';
import { Bug, Github, HelpCircle, ShieldAlert } from 'lucide-react';
import HeaderAuthButtons from '@/components/HeaderAuthButtons';
import { getBillingMode } from '@/lib/billing-mode';
import { APP_CONFIG } from '@/lib/config';
import { PACK, PACK_PRICE } from '@/lib/packs';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
    title: 'Contact',
    description: `How to get help with ${SITE.name}, report a bug or suggest a feature.`,
};

const channels = [
    {
        icon: Bug,
        title: 'Bugs and questions',
        body: 'Open an issue on GitHub. Include what you did, what you expected and what happened. Please leave out your API key and any personal resume details.',
        href: SITE.newIssueUrl,
        cta: 'Open an issue',
    },
    {
        icon: ShieldAlert,
        title: 'Security issues',
        body: 'Please report vulnerabilities privately through GitHub security advisories, not in a public issue.',
        href: SITE.securityUrl,
        cta: 'Report privately',
    },
];

const OWN_KEY = 'your own OpenAI-compatible API key and pay your provider directly for what you use. The key stays in your browser.';

function paymentAnswer(): string {
    const mode = getBillingMode();
    if (mode === 'byok') return `No. You bring ${OWN_KEY}`;
    const pack = `Not to start: your first ${APP_CONFIG.LIMITS.FREE_LIMIT} applications are free. After that, ${PACK.generations} more cost ${PACK_PRICE}, paid once.`;
    return mode === 'hybrid' ? `${pack} You can also use ${OWN_KEY}` : pack;
}

function aiProvider(): string {
    const mode = getBillingMode();
    if (mode === 'byok') return 'the AI provider you chose';
    return mode === 'hybrid' ? 'OpenAI, or to your own AI provider if you use your own key,' : 'OpenAI';
}

export default function ContactPage() {
    return (
        <div className="min-h-screen bg-slate-50 flex flex-col">
            <nav className="border-b border-slate-200 bg-white">
                <div className="container mx-auto px-4 h-16 flex items-center justify-between">
                    <Link href="/">
                        <Logo />
                    </Link>
                    <HeaderAuthButtons />
                </div>
            </nav>

            <main className="flex-1 flex flex-col items-center py-20 px-4">
                <div className="max-w-2xl w-full space-y-12">
                    <div className="text-center space-y-4">
                        <h1 className="text-4xl md:text-5xl font-bold text-slate-900 tracking-tight">Get in touch</h1>
                        <p className="text-lg text-slate-600 max-w-lg mx-auto leading-relaxed">
                            {SITE.name} is an open-source project. Support, bug reports and feature ideas all go through GitHub.
                        </p>
                    </div>

                    <div className="grid gap-6 md:grid-cols-2">
                        {channels.map(({ icon: Icon, title, body, href, cta }) => (
                            <div key={title} className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 flex flex-col gap-4">
                                <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100">
                                    <Icon className="h-6 w-6 text-emerald-600" />
                                </div>
                                <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
                                <p className="text-sm text-slate-600 leading-relaxed flex-1">{body}</p>
                                <a
                                    href={href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                                >
                                    <Github className="h-4 w-4" />
                                    {cta}
                                </a>
                            </div>
                        ))}
                    </div>

                    <div className="space-y-8 pt-4">
                        <h2 className="text-center font-semibold text-slate-900 flex items-center justify-center gap-2">
                            <HelpCircle className="h-5 w-5 text-slate-400" />
                            Before you ask...
                        </h2>

                        <div className="grid md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <h3 className="font-medium text-slate-900">Do I need to pay?</h3>
                                <p className="text-sm text-slate-600 leading-relaxed">
                                    {paymentAnswer()}
                                    {getBillingMode() !== 'byok' && (
                                        <> See <Link href="/terms#refunds" className="underline">refunds</Link>.</>
                                    )}
                                </p>
                            </div>
                            <div className="space-y-2">
                                <h3 className="font-medium text-slate-900">What happens to my resume?</h3>
                                <p className="text-sm text-slate-600 leading-relaxed">
                                    It&apos;s sent to {aiProvider()} to generate your documents. You can turn off saved history or delete your data in Settings. See the{' '}
                                    <Link href="/privacy" className="underline">privacy page</Link>.
                                </p>
                            </div>
                            <div className="space-y-2">
                                <h3 className="font-medium text-slate-900">Can I run it myself?</h3>
                                <p className="text-sm text-slate-600 leading-relaxed">
                                    Yes. It&apos;s MIT-licensed and needs only a Supabase project. The self-hosting guide is in the{' '}
                                    <a href={SITE.repoUrl} className="underline" target="_blank" rel="noopener noreferrer">repository</a>.
                                </p>
                            </div>
                            <div className="space-y-2">
                                <h3 className="font-medium text-slate-900">Can I see an example first?</h3>
                                <p className="text-sm text-slate-600 leading-relaxed">
                                    Yes. The <Link href="/example" className="underline">example result</Link> needs no login and no key.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            <footer className="py-8 text-center text-sm text-slate-500">
                {SITE.name} is open source under the MIT license.
            </footer>
        </div>
    );
}
