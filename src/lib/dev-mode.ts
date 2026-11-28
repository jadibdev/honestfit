// The bypass is for `next dev` on localhost only. It is off in production builds
// and on any Vercel environment, even if the variables are set by mistake.
const BYPASS_POSSIBLE = process.env.NODE_ENV !== 'production' && process.env.VERCEL !== '1';

export function isDevAuthBypassEnabledServer() {
  return (
    BYPASS_POSSIBLE &&
    (process.env.DEV_AUTH_BYPASS === 'true' ||
      process.env.NEXT_PUBLIC_DEV_AUTH_BYPASS === 'true')
  );
}

export function isDevAuthBypassEnabledClient() {
  return (
    process.env.NODE_ENV !== 'production' &&
    process.env.NEXT_PUBLIC_DEV_AUTH_BYPASS === 'true'
  );
}

export function getDevBypassEmail() {
  return (
    process.env.DEV_AUTH_BYPASS_EMAIL ||
    process.env.NEXT_PUBLIC_DEV_AUTH_BYPASS_EMAIL ||
    'local-user@honestfit.local'
  );
}

export function getDevBypassPassword() {
  return (
    process.env.DEV_AUTH_BYPASS_PASSWORD ||
    process.env.NEXT_PUBLIC_DEV_AUTH_BYPASS_PASSWORD ||
    'LocalDevOnly!234'
  );
}

// Playwright's dashboard test sends `x-e2e-bypass: true` to skip the login redirect.
// The header only counts on a local dev server started with E2E_AUTH_BYPASS=true
// (playwright.config.ts sets it). It is ignored in production builds and on Vercel.
export function isE2EAuthBypassAllowed(headerValue: string | null) {
  return BYPASS_POSSIBLE && process.env.E2E_AUTH_BYPASS === 'true' && headerValue === 'true';
}
