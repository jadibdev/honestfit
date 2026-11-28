type HeaderSource = Pick<Headers, 'get'>;

/**
 * Client IP for rate limiting: the first x-forwarded-for entry (the original
 * client as seen by the edge proxy), else x-real-ip. Never the raw header,
 * which can be a comma-separated chain and would give every chain its own bucket.
 */
export function getClientIp(headers: HeaderSource): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'unknown';
}
