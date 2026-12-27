import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { APP_CONFIG } from '@/lib/config';
import { PACK, PACK_FEATURES, PACK_PRICE, REFUND } from '@/lib/packs';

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

/** The free allowance and the generation pack. Shown on the landing page wherever packs are sold. */
export function PricingSection() {
  const centsPerApp = (PACK.price_cents / PACK.generations).toFixed(
    PACK.price_cents % PACK.generations === 0 ? 0 : 1
  );

  return (
    <section id="pricing" className="py-24 bg-slate-950 text-white border-t border-slate-800">
      <div className="container px-4 md:px-6 mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-3xl md:text-5xl font-heading font-bold mb-6 tracking-tight">
            Job hunting is hard enough. No monthly subscriptions.
          </h2>
          <p className="text-slate-300 text-lg md:text-xl leading-relaxed">
            Start with {APP_CONFIG.LIMITS.FREE_LIMIT} full applications free. If you need more, pay {PACK_PRICE} once —
            no auto-renewals, and credits never expire.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col text-slate-300">
            <h3 className="text-lg font-bold">Free</h3>
            <div className="text-3xl font-bold text-white mt-2">$0</div>
            <p className="text-sm text-slate-400 mt-1 mb-6">
              {APP_CONFIG.LIMITS.FREE_LIMIT} tailored applications. No credit card needed.
            </p>
            <Features />
            <Link href="/login">
              <Button className="w-full bg-slate-800 hover:bg-slate-700">Tailor my resume free</Button>
            </Link>
          </div>

          <div className="bg-emerald-700 rounded-2xl p-6 flex flex-col text-white">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-bold">{PACK.generations}-Application Pack</h3>
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold">One-time</span>
            </div>
            <div className="flex items-baseline gap-2 mt-2">
              <div className="text-3xl font-bold">{PACK_PRICE}</div>
              <span className="text-sm text-emerald-50">({centsPerApp}¢ per application)</span>
            </div>
            <p className="text-sm text-emerald-50 mt-1 mb-6">
              Paid once. Never expires. Full refund within {REFUND.days} days if you&apos;ve used fewer than{' '}
              {REFUND.fewerThan}.
            </p>
            <Features />
            <Link href="/login">
              <Button className="w-full bg-white text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 font-bold">
                Get {PACK.generations} applications for {PACK_PRICE}
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
