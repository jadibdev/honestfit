// Redacts API keys and bearer tokens from strings and plain objects before they
// reach logs or error reporting. Safe to use on client and server.

const SECRET_PATTERNS: RegExp[] = [
  // OpenAI-style keys (sk-..., sk-proj-...), OpenRouter (sk-or-...), Groq (gsk_...)
  /\b(?:sk|gsk|rk|pk)[-_][A-Za-z0-9_-]{8,}/g,
  // Bearer tokens
  /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi,
  // OpenAI's own partially-masked echo of a key ("Incorrect API key provided: sk-ab*****xyz")
  /(API key provided:\s*)\S+/gi,
];

export const REDACTED = '[REDACTED]';

export function redactSecrets(input: string): string {
  let out = input;
  for (const pattern of SECRET_PATTERNS) {
    out = out.replace(pattern, (match, prefix?: string) =>
      typeof prefix === 'string' && match.startsWith(prefix) ? `${prefix}${REDACTED}` : REDACTED
    );
  }
  return out;
}

const SENSITIVE_KEY_PATTERN = /(api[-_]?key|authorization|cookie|secret|password|token)/i;

/** Deep-copies a value, redacting secret-looking strings and sensitive keys. */
export function redactDeep<T>(value: T, depth = 0): T {
  if (depth > 6) return value;
  if (typeof value === 'string') return redactSecrets(value) as T;
  if (Array.isArray(value)) return value.map((v) => redactDeep(v, depth + 1)) as T;
  if (value instanceof Error) {
    const copy = new Error(redactSecrets(value.message));
    copy.name = value.name;
    return copy as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = SENSITIVE_KEY_PATTERN.test(k) ? REDACTED : redactDeep(v, depth + 1);
    }
    return out as T;
  }
  return value;
}

/** A short, log-safe description of an error (no stack, secrets redacted). */
export function safeErrorMessage(error: unknown): string {
  if (error instanceof Error) return redactSecrets(`${error.name}: ${error.message}`);
  if (typeof error === 'string') return redactSecrets(error);
  try {
    return redactSecrets(JSON.stringify(error));
  } catch {
    return 'Unknown error';
  }
}
