// @sentry/nextjs 11 ships its build-time config helpers as CommonJS under /config.
import sentryConfig from "@sentry/nextjs/config";

const { withSentryConfig } = sentryConfig;

/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: true,
    // Expose BILLING_MODE to client components (byok | credits | hybrid, default byok).
    env: {
        NEXT_PUBLIC_BILLING_MODE: process.env.BILLING_MODE ?? process.env.NEXT_PUBLIC_BILLING_MODE ?? 'byok',
        // Lets client components show the same free allowance the server charges against.
        NEXT_PUBLIC_FREE_GENERATIONS: process.env.FREE_GENERATIONS ?? '',
        // Tells the sign-in button to use /auth/google. Same condition as getGoogleOAuthConfig().
        NEXT_PUBLIC_GOOGLE_DIRECT_SIGN_IN: String(Boolean(
            process.env.GOOGLE_OAUTH_CLIENT_ID?.trim() &&
            process.env.GOOGLE_OAUTH_CLIENT_SECRET?.trim() &&
            process.env.NEXT_PUBLIC_SITE_URL?.trim()
        )),
    },
    images: {
        unoptimized: true,
    },
    // unpdf ships a self-contained serverless pdf.js build; keep it out of the bundler.
    serverExternalPackages: ['unpdf'],
};

// Sentry is optional: the build is wrapped only when a DSN is set. Source maps are
// uploaded only when SENTRY_AUTH_TOKEN, SENTRY_ORG and SENTRY_PROJECT are all set.
const sentryEnabled = Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN);
const uploadSourceMaps = Boolean(
    process.env.SENTRY_AUTH_TOKEN && process.env.SENTRY_ORG && process.env.SENTRY_PROJECT
);

export default sentryEnabled
    ? withSentryConfig(nextConfig, {
          org: process.env.SENTRY_ORG,
          project: process.env.SENTRY_PROJECT,
          authToken: process.env.SENTRY_AUTH_TOKEN,
          silent: !process.env.CI,
          sourcemaps: { disable: !uploadSourceMaps },
          telemetry: false,
      })
    : nextConfig;
