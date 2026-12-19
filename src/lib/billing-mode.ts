// BILLING_MODE decides who pays for AI calls.
//   byok    (default): each user brings their own API key. No balances, no Stripe.
//   credits: the operator's OPENAI_API_KEY is used and users buy generation packs
//            through Stripe (intended for Stripe test mode / preview deployments).
//   hybrid:  a request with the user's own key runs on that key and is never charged;
//            any other request uses the operator's key and is charged as in credits.
//
// next.config.mjs mirrors BILLING_MODE into NEXT_PUBLIC_BILLING_MODE at build time
// so client components can read it.

export type BillingMode = 'byok' | 'credits' | 'hybrid';

export function parseBillingMode(value: string | undefined | null): BillingMode {
  const mode = value?.trim().toLowerCase();
  return mode === 'credits' || mode === 'hybrid' ? mode : 'byok';
}

/** Server-side billing mode (runtime env). */
export function getBillingMode(): BillingMode {
  return parseBillingMode(process.env.BILLING_MODE ?? process.env.NEXT_PUBLIC_BILLING_MODE);
}

/** Client-side billing mode (inlined at build time). */
export function getClientBillingMode(): BillingMode {
  return parseBillingMode(process.env.NEXT_PUBLIC_BILLING_MODE);
}

export function isCreditsMode(): boolean {
  return getBillingMode() === 'credits';
}
