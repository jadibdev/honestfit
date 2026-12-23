import { createHash } from 'crypto';
import OpenAI from 'openai';
import type { BillingMode } from '@/lib/billing-mode';
import {
  AI_BASE_URL_HEADER,
  AI_KEY_HEADER,
  AI_MODEL_HEADER,
  DEFAULT_ANALYSIS_MODEL,
  DEFAULT_GENERATION_MODEL,
} from './constants';

export interface AiConfig {
  apiKey: string;
  /** OpenAI-compatible base URL. Undefined means api.openai.com. */
  baseURL?: string | undefined;
  /** User-chosen model. Undefined means the app defaults. */
  model?: string | undefined;
  /** Whose key it is. Requests on the operator's key are charged; the user's never are. */
  source: 'user' | 'operator';
}

export type AiConfigResult =
  | { ok: true; config: AiConfig }
  | { ok: false; status: number; error: string };

const KEY_PATTERN = /^[\x21-\x7e]{20,300}$/; // printable ASCII, no whitespace
const MODEL_PATTERN = /^[A-Za-z0-9._:/@-]{1,100}$/;

function allowPrivateBaseUrls() {
  return process.env.ALLOW_PRIVATE_AI_BASE_URL === 'true';
}

function isPrivateHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) {
    return true;
  }
  // IPv4 literals
  const v4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])];
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    );
  }
  // IPv6 literals: loopback, unspecified, link-local, unique-local, v4-mapped
  if (host.includes(':')) {
    return (
      host === '::1' ||
      host === '::' ||
      host.startsWith('fe80') ||
      host.startsWith('fc') ||
      host.startsWith('fd') ||
      host.startsWith('::ffff:')
    );
  }
  return false;
}

/**
 * Validates an OpenAI-compatible base URL. The server makes requests to this
 * URL, so in hosted mode it must be public HTTPS (SSRF guard). Self-hosters can
 * set ALLOW_PRIVATE_AI_BASE_URL=true to reach e.g. a local Ollama.
 */
export function validateBaseUrl(raw: string): { ok: true; url: string } | { ok: false; error: string } {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { ok: false, error: 'Base URL is not a valid URL.' };
  }
  if (url.username || url.password) {
    return { ok: false, error: 'Base URL must not contain credentials.' };
  }
  const privateAllowed = allowPrivateBaseUrls();
  if (url.protocol !== 'https:' && !(privateAllowed && url.protocol === 'http:')) {
    return { ok: false, error: 'Base URL must use https.' };
  }
  if (!privateAllowed && isPrivateHostname(url.hostname)) {
    return { ok: false, error: 'Base URL must point to a public host.' };
  }
  return { ok: true, url: url.toString().replace(/\/$/, '') };
}

export function isValidApiKeyFormat(key: string): boolean {
  return KEY_PATTERN.test(key);
}

export function isValidModelName(model: string): boolean {
  return MODEL_PATTERN.test(model);
}

type HeaderSource = Pick<Headers, 'get'>;

/**
 * Reads the user's AI settings from request headers.
 * Returns ok:false with a client-safe message when the key is missing or malformed.
 */
export function readUserAiConfig(headers: HeaderSource): AiConfigResult {
  const apiKey = headers.get(AI_KEY_HEADER)?.trim() ?? '';
  const rawBaseUrl = headers.get(AI_BASE_URL_HEADER)?.trim() ?? '';
  const rawModel = headers.get(AI_MODEL_HEADER)?.trim() ?? '';

  if (!apiKey) {
    return {
      ok: false,
      status: 401,
      error: 'Add your OpenAI API key in Settings to generate. It stays in your browser.',
    };
  }
  if (!isValidApiKeyFormat(apiKey)) {
    return { ok: false, status: 400, error: 'That API key does not look valid.' };
  }

  let baseURL: string | undefined;
  if (rawBaseUrl) {
    const check = validateBaseUrl(rawBaseUrl);
    if (!check.ok) return { ok: false, status: 400, error: check.error };
    baseURL = check.url;
  }

  let model: string | undefined;
  if (rawModel) {
    if (!isValidModelName(rawModel)) {
      return { ok: false, status: 400, error: 'Model name contains invalid characters.' };
    }
    model = rawModel;
  }

  return { ok: true, config: { apiKey, baseURL, model, source: 'user' } };
}

/** The operator's own key from the environment (credits and hybrid modes). */
export function readOperatorAiConfig(): AiConfigResult {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    return { ok: false, status: 503, error: 'AI service is not configured.' };
  }
  return { ok: true, config: { apiKey, source: 'operator' } };
}

/**
 * Stable, non-reversible identifier for a key (+ base URL). Used to scope the
 * circuit breaker per key so one bad key cannot trip it for everyone.
 */
export function hashAiConfig(config: Pick<AiConfig, 'apiKey' | 'baseURL'>): string {
  return createHash('sha256')
    .update(`${config.baseURL ?? 'openai'}\n${config.apiKey}`)
    .digest('hex')
    .slice(0, 32);
}

export function createAiClient(config: AiConfig): OpenAI {
  return new OpenAI({
    apiKey: config.apiKey,
    baseURL: config.baseURL,
    maxRetries: 0, // retries are handled by the caller
  });
}

export function generationModel(config: AiConfig): string {
  return config.model ?? DEFAULT_GENERATION_MODEL;
}

export function analysisModel(config: AiConfig): string {
  return config.model ?? DEFAULT_ANALYSIS_MODEL;
}

/**
 * Maps a provider error to a status and a message that is safe to show the
 * user. Never includes the raw provider message (it can echo the key).
 * Problems with the operator's key aren't the user's to fix, so they get a general message.
 */
export function mapAiError(error: unknown, source: AiConfig['source'] = 'user'): { status: number; error: string } {
  const status = typeof (error as { status?: unknown })?.status === 'number'
    ? (error as { status: number }).status
    : undefined;
  const message = error instanceof Error ? error.message : '';

  const isKeyProblem = message.includes('Circuit Open') || [401, 403, 404, 429].includes(status ?? 0);
  if (source === 'operator' && isKeyProblem) {
    return { status: 503, error: 'Our AI service is unavailable right now. Please try again later.' };
  }
  if (message.includes('Circuit Open')) {
    return { status: 503, error: 'The AI provider is failing for this key. Please try again in a minute.' };
  }
  if (status === 401 || status === 403) {
    return { status: 401, error: 'Your AI provider rejected the API key. Check it in Settings.' };
  }
  if (status === 404) {
    return { status: 400, error: 'The selected model was not found for this key or provider.' };
  }
  if (status === 429) {
    return { status: 429, error: 'Your AI provider is rate limiting this key or it is out of quota.' };
  }
  if (status !== undefined && status >= 400 && status < 500) {
    return { status: 400, error: 'The AI provider rejected the request.' };
  }
  if ((error as { name?: string })?.name === 'TimeoutError' || (error as { name?: string })?.name === 'AbortError') {
    return { status: 504, error: 'The AI provider took too long to respond. Please try again.' };
  }
  return { status: 502, error: 'The AI provider failed to respond. Please try again.' };
}

/**
 * Picks the AI credentials for a request based on the billing mode:
 * BYOK uses only the user's key; credits mode uses only the operator's key.
 * Hybrid uses the user's key when one is sent, even a malformed one (an error, not
 * a silent charge), and the operator's key otherwise.
 */
export function resolveAiConfig(headers: HeaderSource, mode: BillingMode): AiConfigResult {
  const useOperatorKey =
    mode === 'credits' || (mode === 'hybrid' && !headers.get(AI_KEY_HEADER)?.trim());
  return useOperatorKey ? readOperatorAiConfig() : readUserAiConfig(headers);
}
