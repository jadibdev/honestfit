import { NextResponse } from 'next/server';
import {
  GOOGLE_FLOW_COOKIE,
  GOOGLE_FLOW_MAX_AGE_SECONDS,
  GOOGLE_FLOW_PATH,
  buildGoogleAuthUrl,
  createFlow,
  getGoogleOAuthConfig,
  serializeFlow,
} from '@/lib/google-oauth';

// Each attempt needs fresh secrets.
export const dynamic = 'force-dynamic';

/** Starts the direct Google sign-in. 404 unless it is configured. */
export async function GET() {
  const config = getGoogleOAuthConfig();
  if (!config) return new NextResponse('Not found', { status: 404 });

  const flow = createFlow();
  const response = NextResponse.redirect(buildGoogleAuthUrl(config, flow));
  response.cookies.set(GOOGLE_FLOW_COOKIE, serializeFlow(flow), {
    httpOnly: true,
    secure: config.siteUrl.startsWith('https:'),
    sameSite: 'lax', // Google's redirect back is a cross-site navigation, so 'strict' would drop it.
    path: GOOGLE_FLOW_PATH,
    maxAge: GOOGLE_FLOW_MAX_AGE_SECONDS,
  });
  return response;
}
