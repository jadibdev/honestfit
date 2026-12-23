import { NextResponse } from 'next/server';
import { kv } from '@vercel/kv';
import { safeErrorMessage } from '@/lib/ai/redact';
import type { BillingMode } from '@/lib/billing-mode';
import { isHostedMode } from '@/lib/deployment';
import { isKvConfigured } from '@/lib/kv';
import { logger } from '@/lib/logger';

const COUNTER_TTL_SECONDS = 2 * 24 * 60 * 60;

/** Free requests allowed per UTC day. Unset means no cap when self-hosted, and none allowed when hosted. */
function dailyCap(): number {
  const raw = process.env.FREE_DAILY_CAP?.trim();
  if (!raw) return isHostedMode() ? 0 : Infinity;
  const cap = Number(raw);
  return Number.isInteger(cap) && cap > 0 ? cap : 0;
}

/**
 * Counts one unpaid AI request on the operator's key against the site-wide daily cap.
 * Returns false when the request must not run. Fails closed: a cap that can't be counted
 * allows nothing. A request that fails later still counts, because it may have cost money.
 */
export async function takeFreeRequest(): Promise<boolean> {
  const cap = dailyCap();
  if (cap === Infinity) return true;
  if (cap === 0 || !isKvConfigured()) {
    logger.error('Free requests refused: FREE_DAILY_CAP needs a positive number and Redis');
    return false;
  }
  try {
    const key = `free:daily:${new Date().toISOString().slice(0, 10)}`;
    const used = await kv.incr(key);
    if (used === 1) await kv.expire(key, COUNTER_TTL_SECONDS);
    return used <= cap;
  } catch (error) {
    logger.error('Free request counter unavailable', { error: safeErrorMessage(error) });
    return false;
  }
}

export function freeCapResponse(mode: BillingMode): NextResponse {
  const options = mode === 'hybrid' ? 'Buy a pack, add your own API key' : 'Buy a pack';
  const now = new Date();
  const midnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  return NextResponse.json(
    { error: `Today's free runs are used up. ${options}, or try again tomorrow.`, code: 'free_daily_cap' },
    { status: 429, headers: { 'Retry-After': String(Math.ceil((midnight - now.getTime()) / 1000)) } }
  );
}
