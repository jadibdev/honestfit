import type { Breadcrumb, ErrorEvent, init } from '@sentry/nextjs';
import { AI_SENSITIVE_HEADERS } from '@/lib/ai/constants';
import { REDACTED, redactDeep, redactSecrets } from '@/lib/ai/redact';

const SENSITIVE = new Set<string>(AI_SENSITIVE_HEADERS.map((h) => h.toLowerCase()));

function scrubHeaders(headers: Record<string, string>) {
  const out: Record<string, string> = {};
  for (const [name, value] of Object.entries(headers)) {
    out[name] = SENSITIVE.has(name.toLowerCase()) ? REDACTED : redactSecrets(String(value));
  }
  return out;
}

/** Sentry beforeSend: strips the BYOK key header, cookies and any key-looking strings. */
export function scrubSentryEvent(event: ErrorEvent): ErrorEvent {
  if (event.request) {
    if (event.request.headers) event.request.headers = scrubHeaders(event.request.headers);
    delete event.request.cookies;
    delete event.request.data;
  }
  if (event.message) event.message = redactSecrets(event.message);
  for (const ex of event.exception?.values ?? []) {
    if (ex.value) ex.value = redactSecrets(ex.value);
  }
  if (event.extra) event.extra = redactDeep(event.extra);
  if (event.contexts) event.contexts = redactDeep(event.contexts);
  if (event.breadcrumbs) event.breadcrumbs = event.breadcrumbs.map(scrubSentryBreadcrumb);
  return event;
}

export function scrubSentryBreadcrumb(crumb: Breadcrumb): Breadcrumb {
  if (crumb.message) crumb.message = redactSecrets(crumb.message);
  if (crumb.data) crumb.data = redactDeep(crumb.data);
  return crumb;
}

/**
 * Sentry 11 `dataCollection` (replaces `sendDefaultPii`). Its defaults collect
 * headers, cookies, bodies, AI inputs/outputs and stack-frame variables; any of
 * those can hold the user's AI key, resume text or job description, so all are off.
 * scrubSentryEvent still runs as a second layer.
 */
export const SENTRY_DATA_COLLECTION = {
  userInfo: false,
  cookies: false,
  httpHeaders: false,
  httpBodies: [],
  urlQueryParams: false,
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
  graphQL: { document: false, variables: false },
  databaseQueryData: false,
  queues: false,
  stackFrameVariables: false,
} satisfies NonNullable<NonNullable<Parameters<typeof init>[0]>['dataCollection']>;
