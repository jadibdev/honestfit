import HeaderAuthButtons from '@/components/HeaderAuthButtons';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import Logo from '@/components/Logo';
import { PricingSection } from '@/components/landing/PricingSection';
import { CheckCircle2, FileCheck, Github, KeyRound, ScanSearch, ServerCog, ShieldAlert, Sparkles } from 'lucide-react';
import { getBillingMode } from '@/lib/billing-mode';
import { APP_CONFIG } from '@/lib/config';
import { SITE } from '@/lib/site';

const steps = [
  {
    icon: FileCheck,
    title: 'Upload your resume, paste a job',
    body: 'A PDF resume and the job description are all it needs.',
  },
  {
    icon: Sparkles,
    title: 'Get a tailored resume and cover letter',
    body: 'Your real experience, reworded and reordered for this role, as clean PDFs in five templates.',
  },
  {
    icon: ShieldAlert,
    title: 'Review the honesty check',
    body: 'Claims the model added that your resume doesn’t support are flagged, so you can fix them before sending.',
  },
];

const honesty = [
  'Told never to invent employers, degrees or contact details',
  'Told to leave out skills you don’t have instead of slipping them in',
  'Shows rewritten phrases next to the originals',
  'Lists the job’s requirements your resume doesn’t cover',
];

const byok = [
  'Your key is stored only in your browser. It’s sent with each request over HTTPS, and the server doesn’t store or log it.',
  'You pay your AI provider directly, usually less than a cent per application on the default model.',
  'Works with OpenAI and any OpenAI-compatible API (OpenRouter, Groq, or a local Ollama when self-hosted).',
];

const openSource = [
  'MIT-licensed. Read the code, fork it, run it.',
  'Self-host with a free Supabase project. Sentry, PostHog, Resend, Redis and Stripe are all optional.',
  'Rate limits, per-key circuit breakers and row-level security are built in.',
];

export default function LandingPage() {
  const mode = getBillingMode();
  const sellsPacks = mode !== 'byok';
  const ownKeyAllowed = mode !== 'credits';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <nav className="sticky top-0 z-50 w-full border-b border-white/10 bg-white/80 backdrop-blur-md">
        <div className="container mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
          <Logo />
          <div className="flex items-center gap-4">
            <a
              href={SITE.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              <Github className="h-4 w-4" />
              GitHub
            </a>
            <HeaderAuthButtons />
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-20 pb-24 overflow-hidden bg-white">
        <div className="container relative z-10 px-4 md:px-6 mx-auto text-center max-w-4xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700 mb-8">
            Open source · {sellsPacks ? `${APP_CONFIG.LIMITS.FREE_LIMIT} free applications` : 'Bring your own key'}
          </p>
          <h1 className="text-5xl md:text-6xl font-heading font-bold tracking-tight text-slate-900 mb-6 leading-tight">
            Tailor your resume to each job,<br className="hidden md:block" />
            <span className="text-emerald-600"> without making things up.</span>
          </h1>

          <p className="max-w-2xl mx-auto text-xl text-slate-600 mb-10 leading-relaxed">
            {SITE.name} rewrites your real experience for a specific job description, drafts the cover letter, and flags
            claims it added that your resume doesn’t back up.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-6">
            <Link href="/example">
              <Button size="lg" className="h-14 px-8 text-lg font-semibold shadow-xl shadow-primary/20">
                See an example result
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline" className="h-14 px-8 text-lg font-semibold border-2">
                {sellsPacks ? 'Start free' : 'Try it with your key'}
              </Button>
            </Link>
          </div>
          <p className="text-sm text-slate-500">
            The example needs no login and no API key.
          </p>
        </div>
      </section>

      {/* How it works */}
      <section className="py-24 bg-slate-50">
        <div className="container px-4 md:px-6 mx-auto max-w-5xl">
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-slate-900 text-center mb-12">How it works</h2>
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

      {/* Honesty */}
      <section className="py-24 bg-slate-900 text-white">
        <div className="container px-4 md:px-6 mx-auto max-w-5xl grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-3xl md:text-5xl font-heading font-bold mb-6 tracking-tight">
              A lower match score beats a resume you can’t defend in an interview.
            </h2>
            <p className="text-lg text-slate-300 leading-relaxed">
              Most AI resume tools chase keywords. {SITE.name} is built the other way round: the model is told to keep
              your facts, then audits its own output against your original resume.
            </p>
          </div>
          <ul className="space-y-4">
            {honesty.map((item) => (
              <li key={item} className="flex items-start gap-3 text-slate-200">
                <CheckCircle2 className="h-5 w-5 text-emerald-400 mt-0.5 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Bring your own key + open source */}
      <section className="py-24 bg-white">
        <div className="container px-4 md:px-6 mx-auto max-w-5xl grid md:grid-cols-2 gap-8">
          {ownKeyAllowed && (
            <div className="bg-slate-50 p-8 rounded-2xl border border-slate-100">
              <div className="flex items-center gap-4 mb-6">
                <div className="bg-emerald-100 p-3 rounded-lg text-emerald-700">
                  <KeyRound className="h-6 w-6" />
                </div>
                <h2 className="text-xl font-bold text-slate-900">{sellsPacks ? 'Or use your own key' : 'Bring your own key'}</h2>
              </div>
              <ul className="space-y-4">
                {byok.map((item) => (
                  <li key={item} className="flex items-start text-slate-700">
                    <CheckCircle2 className="h-5 w-5 text-emerald-500 mr-3 mt-0.5 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className={`bg-slate-50 p-8 rounded-2xl border border-slate-100 ${ownKeyAllowed ? '' : 'md:col-span-2'}`}>
            <div className="flex items-center gap-4 mb-6">
              <div className="bg-slate-200 p-3 rounded-lg text-slate-700">
                <ServerCog className="h-6 w-6" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">Open source and self-hostable</h2>
            </div>
            <ul className="space-y-4 mb-6">
              {openSource.map((item) => (
                <li key={item} className="flex items-start text-slate-700">
                  <CheckCircle2 className="h-5 w-5 text-slate-500 mr-3 mt-0.5 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <a
              href={SITE.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <Github className="h-4 w-4" />
              View on GitHub
            </a>
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="py-20 bg-emerald-50/60 border-y border-emerald-100 text-center">
        <div className="container px-4 md:px-6 mx-auto max-w-2xl">
          <ScanSearch className="h-10 w-10 text-emerald-600 mx-auto mb-6" />
          <h2 className="text-3xl font-heading font-bold text-slate-900 mb-4">See what it produces first</h2>
          <p className="text-lg text-slate-600 mb-8">
            A full sample: tailored resume, cover letter, match analysis and honesty warnings for a fictional candidate.
          </p>
          <Link href="/example">
            <Button size="lg" className="h-12 px-8 font-semibold">Open the example</Button>
          </Link>
        </div>
      </section>

      {sellsPacks && <PricingSection />}

      <footer className="py-12 bg-white border-t border-slate-200">
        <div className="container px-4 md:px-6 mx-auto flex flex-col md:flex-row justify-between items-center opacity-80">
          <div className="flex items-center space-x-2 mb-4 md:mb-0">
            <Logo className="scale-75 origin-left" />
            <span className="text-sm text-slate-500">Open source under the MIT license</span>
          </div>
          <div className="flex space-x-8 text-sm text-slate-500">
            <Link href="/example" className="hover:text-primary transition-colors">Example</Link>
            <a href={SITE.repoUrl} target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors">GitHub</a>
            <Link href="/privacy" className="hover:text-primary transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-primary transition-colors">Terms</Link>
            <Link href="/contact" className="hover:text-primary transition-colors">Contact</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
