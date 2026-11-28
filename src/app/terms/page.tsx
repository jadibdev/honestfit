import Link from 'next/link';
import Logo from '@/components/Logo';
import HeaderAuthButtons from '@/components/HeaderAuthButtons';

const H2 = 'text-2xl font-bold text-slate-800 mt-8 mb-4';

export default function TermsPage() {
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
                    <p className="text-slate-600 mb-6">Last updated: November 26, 2026</p>

                    <h2 className={H2}>1. What this is</h2>
                    <p>
                        This is a public demo of an open-source, MIT-licensed resume and cover letter tailoring tool. It is provided
                        free of charge, as a portfolio project, and may change, break, lose data or go offline at any time.
                    </p>

                    <h2 className={H2}>2. Your API key and costs</h2>
                    <p>
                        Generations run on the AI API key you provide. Any usage charges are billed to you by your AI provider.
                        You are responsible for your key, its spending limits and for complying with your provider&apos;s terms.
                    </p>

                    <h2 className={H2}>3. Acceptable use</h2>
                    <p>
                        Use the demo for your own job applications. Don&apos;t try to overload it, get around its rate limits, or use it to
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
                        The demo and the software are provided &quot;as is&quot;, without warranty of any kind, as described in the MIT License.
                        There is no guarantee of interviews or job offers, and the authors are not liable for any damages arising from its use.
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
