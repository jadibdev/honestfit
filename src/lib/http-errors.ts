import { NextResponse } from 'next/server';
import { safeErrorMessage } from '@/lib/ai/redact';

/** An error whose message is safe to show the client. */
export class PublicError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = 'PublicError';
  }
}

/**
 * Converts an unexpected error into a response. Only PublicError messages reach
 * the client; anything else is logged (redacted) and replaced by a generic message.
 */
export function errorResponse(error: unknown, context: string, fallback = 'Something went wrong. Please try again.') {
  if (error instanceof PublicError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  console.error(`${context}:`, safeErrorMessage(error));
  return NextResponse.json({ error: fallback }, { status: 500 });
}
