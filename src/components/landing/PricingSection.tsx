import Link from 'next/link';
import { CheckCircle2, Crown, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { APP_CONFIG } from '@/lib/config';

/** Generation packs. Shown on the landing page in BILLING_MODE=credits only. */
export function PricingSection() {
  return (
    <section className="py-24 bg-slate-950 text-white relative overflow-hidden border-t border-slate-800">
      <div className="absolute inset-0 z-0">
        <div className="absolute top-1/2 left-1/2 w-[800px] h-[800px] bg-primary/10 rounded-full blur-[120px] transform -translate-x-1/2 -translate-y-1/2"></div>
      </div>

      <div className="container relative z-10 px-4 md:px-6 mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-heading font-bold mb-6">Simple, transparent pricing.</h2>
          <p className="text-slate-400 text-xl">Choose the plan that fits your job search.</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 max-w-7xl mx-auto">
          <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 backdrop-blur-sm flex flex-col">
            <div className="mb-4">
              <h3 className="text-lg font-bold text-slate-300">Free</h3>
              <div className="text-3xl font-bold mt-2">$0</div>
              <p className="text-sm text-slate-500 mt-1">Get started with {APP_CONFIG.LIMITS.FREE_LIMIT} job applications.</p>
            </div>
            <ul className="space-y-3 text-sm text-slate-300 mb-8 flex-1">
              <li className="flex items-start"><CheckCircle2 className="w-4 h-4 text-slate-500 mr-2 mt-0.5" /><span>Up to {APP_CONFIG.LIMITS.FREE_LIMIT} tailored job applications</span></li>
              <li className="flex items-start"><CheckCircle2 className="w-4 h-4 text-slate-500 mr-2 mt-0.5" /><span>Includes resumes + cover letters</span></li>
              <li className="flex items-start"><CheckCircle2 className="w-4 h-4 text-slate-500 mr-2 mt-0.5" /><span>Optimization insights</span></li>
              <li className="flex items-start"><CheckCircle2 className="w-4 h-4 text-slate-500 mr-2 mt-0.5" /><span>Clean PDF exports</span></li>
            </ul>
            <Link href="/login"><Button className="w-full bg-slate-800 hover:bg-slate-700">Start Free</Button></Link>
          </div>

          <div className="bg-white border border-blue-100 rounded-2xl p-6 flex flex-col relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <Zap className="w-24 h-24 text-blue-600" />
            </div>
            <div className="mb-4 relative z-10">
              <h3 className="text-lg font-bold text-blue-600">$5 Pack</h3>
              <div className="flex items-baseline gap-1">
                <div className="text-3xl font-extrabold text-slate-900 mt-2">$5</div>
                <span className="text-slate-500 text-sm font-medium">One-time purchase</span>
              </div>
              <p className="text-sm text-slate-600 mt-1">Fast boost for focused applications.</p>
            </div>

            <ul className="space-y-3 text-sm text-slate-700 mb-8 flex-1 relative z-10">
              <li className="flex items-start"><CheckCircle2 className="w-4 h-4 text-blue-500 mr-2 mt-0.5" /><span>Up to {APP_CONFIG.PACKS.pack_50.generations} tailored job applications</span></li>
              <li className="flex items-start"><CheckCircle2 className="w-4 h-4 text-blue-500 mr-2 mt-0.5" /><span>Includes resumes + cover letters</span></li>
              <li className="flex items-start"><CheckCircle2 className="w-4 h-4 text-blue-500 mr-2 mt-0.5" /><span>Multiple templates</span></li>
              <li className="flex items-start"><CheckCircle2 className="w-4 h-4 text-blue-500 mr-2 mt-0.5" /><span>Optimization insights</span></li>
              <li className="flex items-start"><CheckCircle2 className="w-4 h-4 text-blue-500 mr-2 mt-0.5" /><span>Clean PDF exports</span></li>
            </ul>
            <Link href="/login">
              <Button className="w-full bg-white border-2 border-slate-200 text-slate-900 hover:bg-blue-50 hover:border-blue-600 hover:text-blue-600 font-bold transition-all">Get 50 Generations</Button>
            </Link>
          </div>

          <div className="relative bg-primary border-0 rounded-2xl p-6 shadow-2xl shadow-primary/20 transform scale-105 flex flex-col z-10">
            <div className="absolute top-0 right-4 transform -translate-y-1/2 bg-white text-primary px-3 py-0.5 rounded-full text-xs font-bold shadow-md">Most Popular</div>
            <div className="mb-4">
              <h3 className="text-lg font-bold text-white">$9 Pack</h3>
              <div className="flex items-baseline gap-1">
                <div className="text-4xl font-extrabold text-white mt-2">$9</div>
                <span className="text-blue-200 text-sm font-medium">One-time purchase</span>
              </div>
              <p className="text-sm text-blue-100 mt-1">Best for active job hunts.</p>
            </div>
            <ul className="space-y-3 text-sm text-white mb-8 flex-1">
              <li className="flex items-start"><CheckCircle2 className="w-4 h-4 text-white mr-2 mt-0.5" /><span className="font-bold">Up to {APP_CONFIG.PACKS.pack_120.generations} tailored job applications</span></li>
              <li className="flex items-start"><CheckCircle2 className="w-4 h-4 text-white mr-2 mt-0.5" /><span>Includes resumes + cover letters</span></li>
              <li className="flex items-start"><CheckCircle2 className="w-4 h-4 text-white mr-2 mt-0.5" /><span>Multiple templates</span></li>
              <li className="flex items-start"><CheckCircle2 className="w-4 h-4 text-white mr-2 mt-0.5" /><span>Optimization insights</span></li>
              <li className="flex items-start"><CheckCircle2 className="w-4 h-4 text-white mr-2 mt-0.5" /><span>Clean PDF exports</span></li>
            </ul>
            <Link href="/login"><Button className="w-full bg-white text-primary hover:bg-blue-50 font-bold border-0">Get 120 Generations</Button></Link>
          </div>

          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 flex flex-col relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-5"><Crown className="w-24 h-24 text-emerald-600" /></div>
            <div className="mb-4 relative z-10">
              <h3 className="text-lg font-bold text-emerald-400">$15 Pack</h3>
              <div className="flex items-baseline flex-wrap gap-2">
                <div className="text-3xl font-extrabold text-white mt-2">$15</div>
                <span className="text-slate-400 text-sm">One-time purchase</span>
                <span className="bg-amber-500/10 text-amber-500 border border-amber-500/20 px-2 py-0.5 rounded text-xs font-bold uppercase">Best Value</span>
              </div>
              <p className="text-sm text-slate-400 mt-1">Maximum value for sustained applications.</p>
            </div>
            <ul className="space-y-3 text-sm text-slate-300 mb-8 flex-1">
              <li className="flex items-start"><CheckCircle2 className="w-4 h-4 text-emerald-500 mr-2 mt-0.5" /><span className="font-bold text-white">Up to {APP_CONFIG.PACKS.pack_250.generations} tailored job applications</span></li>
              <li className="flex items-start"><CheckCircle2 className="w-4 h-4 text-emerald-500 mr-2 mt-0.5" /><span>Includes resumes + cover letters</span></li>
              <li className="flex items-start"><CheckCircle2 className="w-4 h-4 text-emerald-500 mr-2 mt-0.5" /><span>Multiple templates</span></li>
              <li className="flex items-start"><CheckCircle2 className="w-4 h-4 text-emerald-500 mr-2 mt-0.5" /><span>Optimization insights</span></li>
              <li className="flex items-start"><CheckCircle2 className="w-4 h-4 text-emerald-500 mr-2 mt-0.5" /><span>Clean PDF exports</span></li>
            </ul>
            <Link href="/login"><Button className="w-full bg-slate-800 hover:bg-slate-700 text-white border-2 border-slate-700 hover:border-emerald-500 font-bold">Get 250 Generations</Button></Link>
          </div>
        </div>
      </div>
    </section>
  );
}
