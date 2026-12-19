import { createHash, randomBytes, timingSafeEqual } from 'crypto';

/**
 * Optional direct Google sign-in. Google's consent screen names the host it
 * returns to, which is the Supabase project when Supabase runs the flow. Here
 * Google returns to this site, and Supabase only receives the ID token.
 */

export const GOOGLE_FLOW_COOKIE = 'google_oauth_flow';
export const GOOGLE_FLOW_PATH = '/auth/google';
export const GOOGLE_FLOW_MAX_AGE_SECONDS = 600;

const TOKEN_TIMEOUT_MS = 10_000;

export interface GoogleOAuthConfig {
  clientId: string;
  clientSecret: string;
  siteUrl: string;
}

/** Null unless every variable is set. next.config.mjs tells the sign-in button the same thing. */
export function getGoogleOAuthConfig(): GoogleOAuthConfig | null {
  const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET?.trim();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!clientId || !clientSecret || !siteUrl) return null;
  return { clientId, clientSecret, siteUrl };
}

export function googleRedirectUri({ siteUrl }: GoogleOAuthConfig): string {
  return new URL(`${GOOGLE_FLOW_PATH}/callback`, siteUrl).toString();
}

/** Per-attempt secrets, kept in an httpOnly cookie until Google returns. */
export interface GoogleFlow {
  state: string;
  nonce: string;
  verifier: string;
}

const randomToken = () => randomBytes(32).toString('base64url');

export function createFlow(): GoogleFlow {
  return { state: randomToken(), nonce: randomToken(), verifier: randomToken() };
}

export function serializeFlow({ state, nonce, verifier }: GoogleFlow): string {
  return [state, nonce, verifier].join('.');
}

export function parseFlow(value: string | undefined): GoogleFlow | null {
  const [state, nonce, verifier] = value?.split('.') ?? [];
  return state && nonce && verifier ? { state, nonce, verifier } : null;
}

export function stateMatches(flow: GoogleFlow, received: string | null): boolean {
  const expected = Buffer.from(flow.state);
  const actual = Buffer.from(received ?? '');
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function buildGoogleAuthUrl(config: GoogleOAuthConfig, flow: GoogleFlow): string {
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: googleRedirectUri(config),
    response_type: 'code',
    scope: 'openid email profile',
    state: flow.state,
    // Supabase is given the raw nonce and compares its SHA-256 hex digest to the token's.
    nonce: createHash('sha256').update(flow.nonce).digest('hex'),
    code_challenge: createHash('sha256').update(flow.verifier).digest('base64url'),
    code_challenge_method: 'S256',
  }).toString();
  return url.toString();
}

/** Trades the code for tokens. Throws without Google's response, which can hold tokens. */
export async function exchangeGoogleCode(config: GoogleOAuthConfig, code: string, verifier: string) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: googleRedirectUri(config),
      grant_type: 'authorization_code',
      code_verifier: verifier,
    }),
    signal: AbortSignal.timeout(TOKEN_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Google token exchange failed with status ${res.status}`);

  const { id_token: idToken, access_token: accessToken } = await res.json();
  if (!idToken || !accessToken) throw new Error('Google token exchange returned no tokens');
  return { idToken: String(idToken), accessToken: String(accessToken) };
}
