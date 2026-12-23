import Link from 'next/link';
import Logo from '@/components/Logo';
import HeaderAuthButtons from '@/components/HeaderAuthButtons';
import { getBillingMode } from '@/lib/billing-mode';
import { APP_CONFIG } from '@/lib/config';
import { PACK, PACK_PRICE, REFUND } from '@/lib/packs';
import { SITE } from '@/lib/site';

const H2 = 'text-2xl font-bold text-slate-800 mt-8 mb-4';

function OwnKeyTerms() {
    return (
        <>
            <h2 className={H2}>2. Your API key and costs</h2>
            <p>
                Generations run on the AI API key you provide. Any usage charges are billed to you by your AI provider.
                You are responsible for your key, its spending limits and for complying with your provider&apos;s terms.
            </p>
        </>
    );
}

function PaidTerms({ ownKeyAllowed }: { ownKeyAllowed: boolean }) {
    return (
        <>
            <h2 className={H2}>2. Free applications, packs and refunds</h2>
            <ul className="list-disc pl-5 mt-4 space-y-2">
                <li><strong>Free:</strong> each person gets {APP_CONFIG.LIMITS.FREE_LIMIT} free applications. There is also a daily
                    limit on free use across the whole site, so you may have to wait until the next day. Don&apos;t create extra
                    accounts to get more.</li>
                <li><strong>Pack:</strong> {PACK.generations} applications for {PACK_PRICE} (US dollars), paid once through Stripe.
                    It is not a subscription, and the applications don&apos;t expire while {SITE.name} is running. They belong to
                    your account and can&apos;t be transferred.</li>
                <li><strong>What counts:</strong> one application is one tailored resume and cover letter. If generating it fails,
                    it isn&apos;t counted.</li>
                <li id="refunds"><strong>Refunds:</strong> you can get a full refund within {REFUND.days} days of buying a pack if
                    you have used fewer than {REFUND.fewerThan} of its applications. If you were charged twice, or paid and
                    didn&apos;t get your applications, that is always fixed or refunded. To ask, use the support contact on your Stripe
                    receipt. The refund goes back to the card you paid with, and the pack is removed from your account.
                    This doesn&apos;t limit any refund rights the law gives you.</li>
                <li><strong>Deleting your account</strong> also deletes any applications you have left. If you want a refund, ask
                    for it first.</li>
                {ownKeyAllowed && (
                    <li><strong>Your own API key:</strong> if you use one, your AI provider bills you directly and your pack is not
                        used. You are responsible for your key, its spending limits and your provider&apos;s terms.</li>
                )}
            </ul>
        </>
    );
}

export default function TermsPage() {
    const mode = getBillingMode();
    const paid = mode !== 'byok';
    const operator = process.env.OPERATOR_NAME?.trim() || 'the project’s maintainer';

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
                <h1 className="text-4xl font-bold text-slate-900 mb-8">Terms of Use</h1>
                <div className="prose prose-slate max-w-none">
                    <p className="text-slate-600 mb-6">Last updated: {paid ? 'December 23, 2026' : 'November 26, 2026'}</p>

                    <h2 className={H2}>1. What this is</h2>
                    {paid ? (
                        <p>
                            {SITE.name} is an open-source, MIT-licensed tool that tailors your resume and cover letter to a job. These
                            terms cover this hosted version, which is run by {operator}. It may change, and it may
                            sometimes be unavailable. Keep your own copies of the documents you need.
                        </p>
                    ) : (
                        <p>
                            This is a public demo of an open-source, MIT-licensed resume and cover letter tailoring tool. It is provided
                            free of charge, as a portfolio project, and may change, break, lose data or go offline at any time.
                        </p>
                    )}

                    {paid ? <PaidTerms ownKeyAllowed={mode === 'hybrid'} /> : <OwnKeyTerms />}

                    <h2 className={H2}>3. Acceptable use</h2>
                    <p>
                        Use {paid ? SITE.name : 'the demo'} for your own job applications. Don&apos;t try to overload it, get around its rate limits, or use it to
                        process other people&apos;s personal data without their consent. Abusive accounts may be removed.
                    </p>

                    <h2 className={H2}>4. Your content</h2>
                    <p>
                        You keep all rights to the resumes and job descriptions you upload and the documents generated from them.
                        You are responsible for checking that generated documents are accurate before you send them to anyone. The tool
                        flags claims it could not verify, but it can still make mistakes.
                    </p>

                    <h2 className={H2}>5. No warranty</h2>
                    <p>
                        {paid ? SITE.name : 'The demo'} and the software are provided &quot;as is&quot;, without warranty of any kind, as described in the MIT License.
                        There is no guarantee of interviews or job offers, and the authors are not liable for any damages arising from its use.
                        {paid && ' This doesn’t affect the refunds above, or any rights the law doesn’t allow us to limit.'}
                    </p>

                    <h2 className={H2}>6. Privacy</h2>
                    <p>
                        See the <Link href="/privacy" className="text-primary hover:underline">privacy page</Link> for what is stored and how
                        to delete it.
                    </p>
                </div>
            </div>
        </div>
    );
}
