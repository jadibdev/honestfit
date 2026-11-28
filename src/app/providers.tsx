'use client';

import posthog from 'posthog-js';
import { PostHogProvider as PHProvider } from 'posthog-js/react';
import { useEffect } from 'react';

// Sentry is initialized in src/instrumentation-client.ts (only when a DSN is set).
// PostHog is optional too: it starts only when its key and host are set.
const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const POSTHOG_HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST;

export function Providers({ children }: { children: React.ReactNode }) {
    useEffect(() => {
        if (POSTHOG_KEY && POSTHOG_HOST) {
            posthog.init(POSTHOG_KEY, {
                api_host: POSTHOG_HOST,
                person_profiles: 'identified_only',
                capture_pageview: false, // pageviews are captured manually
            });
        }
    }, []);

    if (!POSTHOG_KEY || !POSTHOG_HOST) return <>{children}</>;

    return <PHProvider client={posthog}>{children}</PHProvider>;
}
