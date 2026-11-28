/**
 * Hosted mode = a public deployment where abuse costs the operator money
 * (the demo). Guardrails fail closed there: no Redis means no service.
 *
 * HOSTED_MODE=true|false wins. Otherwise any Vercel deployment counts as hosted,
 * so a forgotten env var fails safe. Self-hosters on Vercel can set
 * HOSTED_MODE=false to make Redis optional.
 */
export function isHostedMode(): boolean {
  const explicit = process.env.HOSTED_MODE?.trim().toLowerCase();
  if (explicit === 'true') return true;
  if (explicit === 'false') return false;
  return process.env.VERCEL === '1';
}
