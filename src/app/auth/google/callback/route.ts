import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createSignInClient, syncProfile } from '@/lib/auth-session';
import {
  GOOGLE_FLOW_COOKIE,
  GOOGLE_FLOW_PATH,
  exchangeGoogleCode,
  getGoogleOAuthConfig,
  parseFlow,
  stateMatches,
} from '@/lib/google-oauth';
import { logger } from '@/lib/logger';

/** Google returns here. 404 unless the direct sign-in is configured. */
export async function GET(request: Request) {
  const config = getGoogleOAuthConfig();
  if (!config) return new NextResponse('Not found', { status: 404 });

  const finish = (path: string) => {
    const response = NextResponse.redirect(new URL(path, config.siteUrl));
    response.cookies.set(GOOGLE_FLOW_COOKIE, '', { path: GOOGLE_FLOW_PATH, maxAge: 0 });
    return response;
  };

  const { searchParams } = new URL(request.url);
  const flow = parseFlow((await cookies()).get(GOOGLE_FLOW_COOKIE)?.value);
  if (!flow || !stateMatches(flow, searchParams.get('state'))) return finish('/auth/auth-code-error');
  if (searchParams.get('error') === 'access_denied') return finish('/login');

  const code = searchParams.get('code');
  if (!code) return finish('/auth/auth-code-error');

  try {
    const { idToken, accessToken } = await exchangeGoogleCode(config, code, flow.verifier);
    const { supabase, applyCookies } = await createSignInClient();
    const { error } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: idToken,
      access_token: accessToken,
      nonce: flow.nonce,
    });
    if (error) throw error;

    await syncProfile(supabase);
    return applyCookies(finish('/dashboard'));
  } catch (error) {
    logger.error('Google sign-in failed', { reason: error instanceof Error ? error.message : 'unknown' });
    return finish('/auth/auth-code-error');
  }
}
