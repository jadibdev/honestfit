import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { APP_CONFIG } from '@/lib/config';
import { PACK, PACK_FEATURES, PACK_PRICE } from '@/lib/packs';

function Features() {
  return (
    <ul className="space-y-3 text-sm mb-8 flex-1">
      {PACK_FEATURES.map((feature) => (
        <li key={feature} className="flex items-start">
          <CheckCircle2 className="w-4 h-4 mr-2 mt-0.5 shrink-0" />
          <span>{feature}</span>
        </li>
      ))}
    </ul>
  );
}

/** The free allowance and the generation pack. Shown on the landing page in BILLING_MODE=credits only. */
export function PricingSection() {
  return (
    <section className="py-24 bg-slate-950 text-white border-t border-slate-800">
      <div className="container px-4 md:px-6 mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-heading font-bold mb-6">Start free. Pay once if you need more.</h2>
          <p className="text-slate-400 text-xl">No subscription.</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col text-slate-300">
            <h3 className="text-lg font-bold">Free</h3>
            <div className="text-3xl font-bold text-white mt-2">$0</div>
            <p className="text-sm text-slate-400 mt-1 mb-6">{APP_CONFIG.LIMITS.FREE_LIMIT} job applications. No card needed.</p>
            <Features />
            <Link href="/login"><Button className="w-full bg-slate-800 hover:bg-slate-700">Start free</Button></Link>
          </div>

          <div className="bg-primary rounded-2xl p-6 flex flex-col text-white">
            <h3 className="text-lg font-bold">Pack</h3>
            <div className="text-3xl font-bold mt-2">{PACK_PRICE}</div>
            <p className="text-sm text-blue-100 mt-1 mb-6">{PACK.generations} job applications, paid once. They don&apos;t expire.</p>
            <Features />
            <Link href="/login"><Button className="w-full bg-white text-primary hover:bg-blue-50 font-bold">Get {PACK.generations} applications</Button></Link>
          </div>
        </div>
      </div>
    </section>
  );
}
