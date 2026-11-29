import { REDACTED, redactSecrets } from '@/lib/ai/redact';

/**
 * Scrubbing for everything sent to PostHog, browser and server alike.
 *
 * - Property names that can hold the user's AI key, cookies, headers, request
 *   bodies or resume / job text are replaced with [REDACTED] at any depth.
 * - Every string is passed through redactSecrets (sk-…, Bearer …, OpenAI's
 *   "API key provided: …" echo).
 * - Exception messages are cut to EXCEPTION_VALUE_MAX characters, so a message
 *   that quotes user input can't carry a whole resume, and stack-frame
 *   variables are dropped.
 *
 * PostHog's own `token` property (the public project key) is left alone.
 */

const SENSITIVE_KEY =
  /(api[-_]?key|authorization|cookie|password|secret|headers?$|body|resume|job[-_]?description|cover[-_]?letter|^vars$)/i;

export const EXCEPTION_VALUE_MAX = 300;
const MAX_DEPTH = 12;

function scrubValue(value: unknown, depth: number): unknown {
  if (typeof value === 'string') return redactSecrets(value);
  if (depth > MAX_DEPTH) return REDACTED;
  if (Array.isArray(value)) return value.map((v) => scrubValue(v, depth + 1));
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = SENSITIVE_KEY.test(k) ? REDACTED : scrubValue(v, depth + 1);
    }
    return out;
  }
  return value;
}

function truncate(value: unknown): unknown {
  if (typeof value !== 'string' || value.length <= EXCEPTION_VALUE_MAX) return value;
  return `${value.slice(0, EXCEPTION_VALUE_MAX)}… [truncated]`;
}

/** Scrubs one event's properties. Returns a copy; the input is not modified. */
export function scrubPostHogProperties<T extends Record<string, unknown> | undefined>(properties: T): T {
  if (!properties) return properties;
  const out = scrubValue(properties, 0) as Record<string, unknown>;

  if (Array.isArray(out.$exception_list)) {
    out.$exception_list = out.$exception_list.map((entry) => {
      if (!entry || typeof entry !== 'object') return entry;
      const ex = { ...(entry as Record<string, unknown>) };
      ex.value = truncate(ex.value);
      return ex;
    });
  }
  for (const key of ['$exception_message', '$exception_values']) {
    if (key in out) out[key] = Array.isArray(out[key]) ? (out[key] as unknown[]).map(truncate) : truncate(out[key]);
  }
  return out as T;
}

type BrowserEvent = { properties: Record<string, unknown>; $set?: Record<string, unknown>; $set_once?: Record<string, unknown> };

/** posthog-js `before_send`. */
export function scrubPostHogEvent<T extends BrowserEvent>(event: T | null): T | null {
  if (!event) return null;
  const out: T = { ...event, properties: scrubPostHogProperties(event.properties) };
  if (event.$set) out.$set = scrubPostHogProperties(event.$set);
  if (event.$set_once) out.$set_once = scrubPostHogProperties(event.$set_once);
  return out;
}
