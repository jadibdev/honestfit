import { APP_CONFIG } from '@/lib/config';

export const PACK_ID = 'pack_250' satisfies keyof typeof APP_CONFIG.PACKS;
export const PACK = APP_CONFIG.PACKS[PACK_ID];
export const PACK_PRICE = `$${PACK.price_cents / 100}`;

export const PACK_FEATURES = [
  'A tailored resume and cover letter each time',
  'Match score and honesty check',
  'PDF downloads',
];
