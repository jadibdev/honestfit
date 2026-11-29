import type { PostHog } from 'posthog-node';
import { isPostHogConfigured } from '@/lib/integrations';
import { scrubPostHogProperties } from '@/lib/posthog-scrub';

/**
 * Server-side PostHog error capture. A no-op unless NEXT_PUBLIC_POSTHOG_KEY and
 * NEXT_PUBLIC_POSTHOG_HOST are set. Events carry no distinct id (personless),
 * no headers, cookies or bodies: only the scrubbed exception and the route.
 */

let client: Promise<PostHog> | null = null;

function getClient(): Promise<PostHog> | null {
  if (!isPostHogConfigured()) return null;
  client ??= import('posthog-node').then(
    ({ PostHog }) =>
      new PostHog(process.env.NEXT_PUBLIC_POSTHOG_KEY!, {
        host: process.env.NEXT_PUBLIC_POSTHOG_HOST!,
        flushAt: 1,
        flushInterval: 0,
        beforeSend: (event) =>
          event.properties ? { ...event, properties: scrubPostHogProperties(event.properties) } : event,
      })
  );
  return client;
}

export type ServerErrorContext = {
  /** Request path without the query string. */
  path?: string | undefined;
  method?: string | undefined;
  /** Where it was caught, e.g. "onRequestError" or the errorResponse context. */
  source: string;
};

/** Sends one exception to PostHog. Never throws. */
export async function captureServerException(error: unknown, context: ServerErrorContext): Promise<void> {
  const pending = getClient();
  if (!pending) return;
  try {
    const posthog = await pending;
    await posthog.captureExceptionImmediate(error, {
      properties: {
        source: context.source,
        ...(context.path ? { path: context.path.split('?')[0] } : {}),
        ...(context.method ? { method: context.method } : {}),
      },
    });
  } catch {
    // Monitoring must never break a request.
  }
}

/** Test hook. */
export function resetPostHogServerForTests() {
  client = null;
}
