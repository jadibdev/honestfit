'use client';

import posthog from 'posthog-js';
import { PostHogProvider as PHProvider } from 'posthog-js/react';
import { useEffect } from 'react';
import { scrubPostHogEvent } from '@/lib/posthog-scrub';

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
                // Error tracking: unhandled errors and promise rejections.
                capture_exceptions: true,
                // Clicked elements' text and attributes could hold resume or job text.
                mask_all_text: true,
                mask_all_element_attributes: true,
                // No session replay: pages show resumes and job descriptions.
                disable_session_recording: true,
                // Last layer: strip keys, cookies, headers, bodies and long exception text.
                before_send: scrubPostHogEvent,
            });
        }
    }, []);

    if (!POSTHOG_KEY || !POSTHOG_HOST) return <>{children}</>;

    return <PHProvider client={posthog}>{children}</PHProvider>;
}
