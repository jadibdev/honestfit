import HeaderAuthButtons from '@/components/HeaderAuthButtons';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import Logo from '@/components/Logo';
import { PricingSection } from '@/components/landing/PricingSection';
import { ArrowRight, CheckCircle2, FileCheck, FileDown, ScanSearch, ShieldCheck } from 'lucide-react';
import { getBillingMode } from '@/lib/billing-mode';
import { APP_CONFIG } from '@/lib/config';
import { SAMPLE_APPLICATION } from '@/lib/example/sample-application';
import { PACK, PACK_PRICE } from '@/lib/packs';
import { SITE } from '@/lib/site';

const steps = [
  {
    icon: FileCheck,
    title: 'Upload once, paste any job',
    body: 'Drop in your PDF or text resume and paste the job description.',
  },
  {
    icon: ScanSearch,
    title: 'Check your fit and gaps first',
    body: 'See your match score, matched skills, and the top requirements missing from your resume before you apply.',
  },
  {
    icon: FileDown,
    title: 'Download ready-to-send PDFs',
    body: 'Get a tailored resume and matching cover letter in five clean templates, with every rewrite explained.',
  },
];

const receipts = [
  'Side-by-side phrase diffs showing every rewritten line next to your original',
  'Skill mapping and gap analysis — missing requirements are listed instead of quietly slipped in',
  'Pre-send honesty check flagging claims or assumptions to review before you submit',
  'Five clean, parser-friendly PDF templates built for both hiring software and human recruiters',
];

const sampleDiff = SAMPLE_APPLICATION.analysis.phrase_changes?.[0];
const sampleHonestyNote = SAMPLE_APPLICATION.analysis.honesty_warnings?.[1];
const sampleMatched = SAMPLE_APPLICATION.analysis.keywordsMatched.slice(0, 4);
const sampleMissing = SAMPLE_APPLICATION.analysis.gap_analysis?.missing_from_resume.slice(0, 3) ?? [];

export default function LandingPage() {
  const mode = getBillingMode();
  const sellsPacks = mode !== 'byok';
  const ownKeyAllowed = mode !== 'credits';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <nav className="sticky top-0 z-50 w-full border-b border-slate-200/70 bg-white/85 backdrop-blur-md">
        <div className="container mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
          <Logo />
          <div className="flex items-center gap-6">
            <div className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
              <a href="#how-it-works" className="hover:text-slate-900 transition-colors">
                How it works
              </a>
              <Link href="/example" className="hover:text-slate-900 transition-colors">
                Example
              </Link>
              {sellsPacks && (
                <a href="#pricing" className="hover:text-slate-900 transition-colors">
                  Pricing
                </a>
              )}
            </div>
            <HeaderAuthButtons />
          </div>
        </div>
      </nav>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative pt-10 pb-20 md:pt-12 md:pb-24 overflow-hidden bg-white">
          <div className="container relative z-10 px-4 md:px-6 mx-auto text-center max-w-4xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-sm font-medium text-emerald-700 mb-5">
              {sellsPacks
                ? `${APP_CONFIG.LIMITS.FREE_LIMIT} free applications · No card · No subscription`
                : 'Bring your own API key · Pay your AI provider directly'}
            </p>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-heading font-bold tracking-tight text-slate-900 mb-4 leading-tight">
              Tailor your resume to every job in 60 seconds{' '}
              <span className="text-emerald-600">
                without inventing experience{sellsPacks ? ' — or a subscription' : ''}.
              </span>
            </h1>

            <p className="max-w-2xl mx-auto text-lg md:text-xl text-slate-600 mb-6 leading-relaxed">
              Upload your resume and paste any job description. {SITE.name} rewrites your real background to match what
              hiring managers and hiring software look for, drafts a matching cover letter, and shows every edit side by
              side.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-4">
              <Link href="/login">
                <Button size="lg" className="h-14 px-8 text-lg font-semibold shadow-xl shadow-primary/20">
                  {sellsPacks ? 'Tailor my resume free' : 'Try it with your key'}
                </Button>
              </Link>
              <Link href="/example">
                <Button size="lg" variant="outline" className="h-14 px-8 text-lg font-semibold border-2">
                  See a real example
                </Button>
              </Link>
            </div>
            <p className="text-sm text-slate-500">
              {sellsPacks
                ? `Includes ${APP_CONFIG.LIMITS.FREE_LIMIT} free tailored resumes and cover letters (PDF). After that, ${PACK_PRICE} once for ${PACK.generations} — never a subscription.`
                : 'Browse the full sample result with no sign-in required.'}
            </p>

            {sampleDiff && (
              <div className="mt-8 text-left bg-slate-50 border border-slate-200 rounded-2xl p-5 md:p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-slate-200/80">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    <span>Side-by-side diff preview</span>
                  </div>
                  <Link
                    href="/example"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    Inspect full sample
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="grid md:grid-cols-2 gap-4 mb-4">
                  <div className="bg-white rounded-xl border border-slate-200 p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-400 mb-1.5">Your original bullet</p>
                    <p className="text-sm text-slate-600 line-through decoration-slate-300">
                      &ldquo;{sampleDiff.original}&rdquo;
                    </p>
                  </div>
                  <div className="bg-emerald-50/60 rounded-xl border border-emerald-200 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">Tailored for the role</p>
                      <span className="text-[11px] font-medium text-emerald-800 bg-white border border-emerald-200 rounded-full px-2 py-0.5">
                        {sampleDiff.reason}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-900">&ldquo;{sampleDiff.new}&rdquo;</p>
                  </div>
                </div>

                {sampleHonestyNote && (
                  <p className="text-xs text-slate-600 bg-amber-50/80 border border-amber-200/80 rounded-lg px-3 py-2 mb-4">
                    <span className="font-semibold text-amber-900">Honesty check:</span> {sampleHonestyNote}
                  </p>
                )}

                <div className="grid sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <p className="font-semibold text-slate-500 mb-2">Matched from your resume</p>
                    <div className="flex flex-wrap gap-1.5">
                      {sampleMatched.map((skill) => (
                        <span
                          key={skill}
                          className="px-2.5 py-1 rounded-md bg-white border border-emerald-200 text-emerald-800 font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-500 mb-2">Missing from resume (left out, not faked)</p>
                    <div className="flex flex-wrap gap-1.5">
                      {sampleMissing.map((skill) => (
                        <span
                          key={skill}
                          className="px-2.5 py-1 rounded-md bg-white border border-amber-200 text-amber-800 font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="py-24 bg-slate-50 border-t border-slate-100">
          <div className="container px-4 md:px-6 mx-auto max-w-5xl">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <h2 className="text-3xl md:text-4xl font-heading font-bold text-slate-900 mb-3">How it works</h2>
              <p className="text-lg text-slate-600">
                Stop spending 45 minutes rewriting the same resume for every opening.
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-8">
              {steps.map(({ icon: Icon, title, body }, i) => (
                <div key={title} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                  <div className="h-12 w-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mb-4">
                    <Icon className="h-6 w-6" />
                  </div>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400 mb-1">Step {i + 1}</p>
                  <h3 className="text-lg font-semibold text-slate-900 mb-2">{title}</h3>
                  <p className="text-slate-600">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Why Honestfit */}
        <section className="py-24 bg-slate-900 text-white">
          <div className="container px-4 md:px-6 mx-auto max-w-5xl grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl md:text-5xl font-heading font-bold mb-6 tracking-tight">
                Built to get you interviews — and hold up in the room.
              </h2>
              <p className="text-lg text-slate-300 leading-relaxed">
                Generic AI tools pad resumes with buzzwords and skills you&apos;ve never used. {SITE.name} aligns your
                actual experience to the role&apos;s language and shows its receipts before you submit.
              </p>
            </div>
            <ul className="space-y-4">
              {receipts.map((item) => (
                <li key={item} className="flex items-start gap-3 text-slate-200">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400 mt-0.5 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {sellsPacks && <PricingSection />}

        {/* Closing CTA */}
        <section className="py-20 bg-emerald-50/60 border-y border-emerald-100 text-center">
          <div className="container px-4 md:px-6 mx-auto max-w-2xl">
            <h2 className="text-3xl font-heading font-bold text-slate-900 mb-4">
              Ready to apply without rewriting from scratch?
            </h2>
            <p className="text-lg text-slate-600 mb-8">
              {sellsPacks
                ? `Start with ${APP_CONFIG.LIMITS.FREE_LIMIT} free tailored applications, or browse a complete sample first.`
                : 'Browse a complete sample first, or sign in to run with your own API key.'}
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/login">
                <Button size="lg" className="h-12 px-8 font-semibold">
                  {sellsPacks ? 'Tailor my resume free' : 'Try it with your key'}
                </Button>
              </Link>
              <Link href="/example">
                <Button size="lg" variant="outline" className="h-12 px-8 font-semibold bg-white">
                  Open the example
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="py-12 bg-white border-t border-slate-200">
        <div className="container px-4 md:px-6 mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center space-x-2">
              <Logo className="scale-75 origin-left" />
              <span className="text-sm text-slate-500">
                {sellsPacks ? 'Honest resume tailoring, without subscriptions.' : 'Open-source resume tailoring.'}
              </span>
            </div>
            <div className="flex flex-wrap justify-center gap-6 text-sm text-slate-500">
              <Link href="/example" className="hover:text-primary transition-colors">Example</Link>
              <Link href="/privacy" className="hover:text-primary transition-colors">Privacy</Link>
              <Link href="/terms" className="hover:text-primary transition-colors">Terms</Link>
              <Link href="/contact" className="hover:text-primary transition-colors">Contact</Link>
              <a
                href={SITE.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-primary transition-colors"
              >
                GitHub
              </a>
            </div>
          </div>

          <p className="mt-8 pt-6 border-t border-slate-100 text-xs text-slate-500 text-center md:text-left">
            Open source under the MIT license.{' '}
            {sellsPacks && ownKeyAllowed && (
              <>
                Prefer to use your own OpenAI-compatible API key or self-host? Add a key anytime in Settings or inspect
                the code on{' '}
                <a
                  href={SITE.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-slate-700"
                >
                  GitHub
                </a>
                .
              </>
            )}
            {sellsPacks && !ownKeyAllowed && (
              <>
                Inspect the code or self-host from{' '}
                <a
                  href={SITE.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-slate-700"
                >
                  GitHub
                </a>
                .
              </>
            )}
            {!sellsPacks && (
              <>
                Your API key is stored only in your browser and sent over HTTPS without being stored or logged. Works
                with OpenAI and OpenAI-compatible providers.
              </>
            )}
          </p>
        </div>
      </footer>
    </div>
  );
}
