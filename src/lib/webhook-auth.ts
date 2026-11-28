import { timingSafeEqual } from 'crypto';

type HeaderSource = Pick<Headers, 'get'>;

/** Reads a shared webhook secret from `x-webhook-secret` or `Authorization: Bearer`. */
export function readWebhookSecret(headers: HeaderSource): string | null {
  const header = headers.get('x-webhook-secret');
  if (header) return header.trim();
  const auth = headers.get('authorization');
  if (auth?.toLowerCase().startsWith('bearer ')) return auth.slice(7).trim();
  return null;
}

/** Constant-time comparison. False when either side is missing (fail closed). */
export function isAuthorizedWebhook(provided: string | null, expected: string | undefined): boolean {
  if (!expected || !provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
