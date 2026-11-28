import { NextResponse } from 'next/server';
import type { Limiter } from '@/lib/ratelimit';
import { safeErrorMessage } from '@/lib/ai/redact';

export function formatRetryWindow(seconds: number) {
  if (seconds >= 60) {
    const minutes = Math.ceil(seconds / 60);
    return `${minutes} minute${minutes === 1 ? '' : 's'}`;
  }
  return `${seconds} second${seconds === 1 ? '' : 's'}`;
}

/**
 * Applies a limiter. Returns a response to send (429 or 503) or null to continue.
 * Any limiter error fails closed with 503.
 */
export async function enforceRateLimit(
  limiter: Limiter,
  identifier: string,
  tooManyMessage: (retryWindow: string) => string = (w) => `Too many requests. Please try again in ${w}.`
): Promise<NextResponse | null> {
  try {
    const { success, reset } = await limiter.limit(identifier);
    if (success) return null;
    const retryAfterSeconds = Math.max(1, Math.ceil((reset - Date.now()) / 1000));
    return NextResponse.json(
      { error: tooManyMessage(formatRetryWindow(retryAfterSeconds)) },
      { status: 429, headers: { 'Retry-After': String(retryAfterSeconds) } }
    );
  } catch (error) {
    console.error('Rate limit unavailable (failing closed):', safeErrorMessage(error));
    return NextResponse.json(
      { error: 'Service temporarily unavailable. Please try again later.' },
      { status: 503 }
    );
  }
}
