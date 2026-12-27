import { APP_CONFIG } from '@/lib/config';

export const PACK_ID = 'pack_250' satisfies keyof typeof APP_CONFIG.PACKS;
export const PACK = APP_CONFIG.PACKS[PACK_ID];
export const PACK_PRICE = `$${PACK.price_cents / 100}`;

/** The refund promise on the terms page and in the purchase dialog. */
export const REFUND = { days: 14, fewerThan: 10 };

export const PACK_FEATURES = [
  'Tailored resume and matching cover letter',
  'Fit score, skill gaps, and side-by-side phrase diffs',
  'Pre-send honesty check before you submit',
  '5 clean, ATS-ready PDF templates',
];
