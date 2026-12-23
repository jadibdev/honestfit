// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  hashAiConfig,
  mapAiError,
  readUserAiConfig,
  resolveAiConfig,
  validateBaseUrl,
} from './byok';
import { AI_BASE_URL_HEADER, AI_KEY_HEADER, AI_MODEL_HEADER } from './constants';
import { circuitKeys } from '@/lib/generator';

const KEY = 'sk-test-0123456789abcdefghijklmnop';

function h(values: Record<string, string>) {
  return new Headers(values);
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('readUserAiConfig', () => {
  it('requires a key', () => {
    expect(readUserAiConfig(h({}))).toMatchObject({ ok: false, status: 401 });
  });

  it('rejects malformed keys', () => {
    expect(readUserAiConfig(h({ [AI_KEY_HEADER]: 'short' }))).toMatchObject({ ok: false, status: 400 });
    expect(readUserAiConfig(h({ [AI_KEY_HEADER]: 'sk-has spaces in it 1234567890' }))).toMatchObject({ ok: false });
  });

  it('accepts a key with optional base URL and model', () => {
    const result = readUserAiConfig(
      h({
        [AI_KEY_HEADER]: KEY,
        [AI_BASE_URL_HEADER]: 'https://openrouter.ai/api/v1/',
        [AI_MODEL_HEADER]: 'openai/gpt-4o-mini',
      })
    );
    expect(result).toEqual({
      ok: true,
      config: { apiKey: KEY, baseURL: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4o-mini', source: 'user' },
    });
  });

  it('rejects invalid model names', () => {
    expect(readUserAiConfig(h({ [AI_KEY_HEADER]: KEY, [AI_MODEL_HEADER]: 'gpt 4; drop' }))).toMatchObject({
      ok: false,
      status: 400,
    });
  });

  it('never echoes the key in error messages', () => {
    const result = readUserAiConfig(h({ [AI_KEY_HEADER]: KEY, [AI_BASE_URL_HEADER]: 'http://example.com' }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).not.toContain(KEY);
  });
});

describe('validateBaseUrl (SSRF guard)', () => {
  it.each([
    'http://api.example.com/v1',
    'https://localhost:11434/v1',
    'https://127.0.0.1/v1',
    'https://10.0.0.5/v1',
    'https://192.168.1.10/v1',
    'https://169.254.169.254/latest',
    'https://[::1]/v1',
    'https://user:pass@api.example.com/v1',
    'not a url',
  ])('rejects %s in hosted mode', (url) => {
    expect(validateBaseUrl(url).ok).toBe(false);
  });

  it('accepts public https URLs', () => {
    expect(validateBaseUrl('https://api.groq.com/openai/v1')).toEqual({
      ok: true,
      url: 'https://api.groq.com/openai/v1',
    });
  });

  it('allows local http when ALLOW_PRIVATE_AI_BASE_URL=true', () => {
    vi.stubEnv('ALLOW_PRIVATE_AI_BASE_URL', 'true');
    expect(validateBaseUrl('http://localhost:11434/v1').ok).toBe(true);
  });
});

describe('resolveAiConfig', () => {
  it('byok mode uses only the user key, even when an operator key exists', () => {
    vi.stubEnv('OPENAI_API_KEY', 'sk-operator-0123456789abcdefghij');
    expect(resolveAiConfig(h({ [AI_KEY_HEADER]: KEY }), 'byok')).toMatchObject({
      ok: true,
      config: { source: 'user', apiKey: KEY },
    });
    expect(resolveAiConfig(h({}), 'byok')).toMatchObject({ ok: false, status: 401 });
  });

  it('credits mode uses only the operator key and ignores a user key', () => {
    vi.stubEnv('OPENAI_API_KEY', 'sk-operator-0123456789abcdefghij');
    expect(resolveAiConfig(h({ [AI_KEY_HEADER]: KEY }), 'credits')).toMatchObject({
      ok: true,
      config: { source: 'operator', apiKey: 'sk-operator-0123456789abcdefghij' },
    });
  });

  it('hybrid mode uses the user key when one is sent', () => {
    vi.stubEnv('OPENAI_API_KEY', 'sk-operator-0123456789abcdefghij');
    expect(resolveAiConfig(h({ [AI_KEY_HEADER]: KEY }), 'hybrid')).toMatchObject({
      ok: true,
      config: { source: 'user', apiKey: KEY },
    });
  });

  it('hybrid mode without a user key uses the operator key and ignores the user base URL and model', () => {
    vi.stubEnv('OPENAI_API_KEY', 'sk-operator-0123456789abcdefghij');
    const headers = h({
      [AI_KEY_HEADER]: ' ',
      [AI_BASE_URL_HEADER]: 'https://attacker.example.com/v1',
      [AI_MODEL_HEADER]: 'expensive-model',
    });
    expect(resolveAiConfig(headers, 'hybrid')).toEqual({
      ok: true,
      config: { source: 'operator', apiKey: 'sk-operator-0123456789abcdefghij' },
    });
  });

  it('hybrid mode rejects a malformed user key instead of falling back to the operator key', () => {
    vi.stubEnv('OPENAI_API_KEY', 'sk-operator-0123456789abcdefghij');
    expect(resolveAiConfig(h({ [AI_KEY_HEADER]: 'short' }), 'hybrid')).toMatchObject({ ok: false, status: 400 });
  });

  it('credits mode without an operator key is a 503', () => {
    vi.stubEnv('OPENAI_API_KEY', '');
    expect(resolveAiConfig(h({}), 'credits')).toMatchObject({ ok: false, status: 503 });
  });
});

describe('hashAiConfig / circuit breaker scoping', () => {
  it('is stable, short and does not contain the key', () => {
    const a = hashAiConfig({ apiKey: KEY });
    expect(a).toHaveLength(32);
    expect(a).toBe(hashAiConfig({ apiKey: KEY }));
    expect(a).not.toContain(KEY.slice(3, 12));
  });

  it('differs per key and per base URL', () => {
    const base = hashAiConfig({ apiKey: KEY });
    expect(hashAiConfig({ apiKey: `${KEY}x` })).not.toBe(base);
    expect(hashAiConfig({ apiKey: KEY, baseURL: 'https://api.groq.com/openai/v1' })).not.toBe(base);
  });

  it('gives each key its own breaker keys', () => {
    const one = circuitKeys({ apiKey: KEY });
    const two = circuitKeys({ apiKey: `${KEY}x` });
    expect(one.open).not.toBe(two.open);
    expect(one.open).not.toContain(KEY);
  });
});

describe('mapAiError', () => {
  it('maps auth failures to 401 without the provider message', () => {
    const err = Object.assign(new Error(`Incorrect API key provided: ${KEY}`), { status: 401 });
    const mapped = mapAiError(err);
    expect(mapped.status).toBe(401);
    expect(mapped.error).not.toContain('sk-');
  });

  it('maps quota, server and breaker errors', () => {
    expect(mapAiError(Object.assign(new Error('x'), { status: 429 })).status).toBe(429);
    expect(mapAiError(Object.assign(new Error('x'), { status: 500 })).status).toBe(502);
    expect(mapAiError(new Error('AI Service Temporarily Unavailable (Circuit Open)')).status).toBe(503);
  });

  it("never blames the user's key for a problem with the operator's", () => {
    for (const status of [401, 403, 404, 429]) {
      const mapped = mapAiError(Object.assign(new Error('x'), { status }), 'operator');
      expect(mapped.status).toBe(503);
      expect(mapped.error).not.toMatch(/key|Settings/);
    }
  });
});
