// Browser-side Sentry. Runs only when NEXT_PUBLIC_SENTRY_DSN is set.
import * as Sentry from '@sentry/nextjs';
import { SENTRY_DATA_COLLECTION, scrubSentryBreadcrumb, scrubSentryEvent } from '@/lib/sentry-scrub';

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
    Sentry.init({
        dsn,
        // Never send the user's AI key, cookies or request bodies.
        dataCollection: SENTRY_DATA_COLLECTION,
        beforeSend: (event) => scrubSentryEvent(event),
        beforeBreadcrumb: (crumb) => scrubSentryBreadcrumb(crumb),
        tracesSampleRate: Number(process.env.NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE ?? 0.1),
    });
}

export const onRouterTransitionStart = dsn ? Sentry.captureRouterTransitionStart : undefined;
