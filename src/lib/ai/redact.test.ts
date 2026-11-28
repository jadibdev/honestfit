import { describe, expect, it } from 'vitest';
import { redactDeep, redactSecrets, safeErrorMessage } from './redact';
import { scrubSentryEvent } from '@/lib/sentry-scrub';
import { AI_KEY_HEADER } from './constants';

const KEY = 'sk-proj-AbCdEf0123456789XYZ_abc';

describe('redactSecrets', () => {
  it('redacts OpenAI, Groq and bearer tokens', () => {
    expect(redactSecrets(`key=${KEY}`)).toBe('key=[REDACTED]');
    expect(redactSecrets('gsk_abcdefghijklmnop')).toBe('[REDACTED]');
    expect(redactSecrets('Authorization: Bearer abc.def.ghijklmnop')).toBe('Authorization: [REDACTED]');
  });

  it('redacts the masked key echo in provider errors', () => {
    expect(redactSecrets('Incorrect API key provided: sk-ab*****wxyz. You can find')).not.toContain('wxyz');
  });

  it('leaves normal text alone', () => {
    expect(redactSecrets('Senior Software Engineer at Acme')).toBe('Senior Software Engineer at Acme');
  });
});

describe('redactDeep / safeErrorMessage', () => {
  it('redacts sensitive keys and nested strings', () => {
    const out = redactDeep({ apiKey: KEY, nested: { msg: `failed with ${KEY}` }, list: [KEY] });
    expect(JSON.stringify(out)).not.toContain(KEY);
    expect(out.apiKey).toBe('[REDACTED]');
  });

  it('redacts error messages', () => {
    expect(safeErrorMessage(new Error(`bad key ${KEY}`))).toBe('Error: bad key [REDACTED]');
  });
});

describe('scrubSentryEvent', () => {
  it('removes the key header, cookies and body', () => {
    const event = scrubSentryEvent({
      type: undefined,
      message: `boom ${KEY}`,
      request: {
        headers: { [AI_KEY_HEADER]: KEY, cookie: 'sb=1', 'user-agent': 'x' },
        cookies: { sb: '1' },
        data: 'resume text',
      },
      exception: { values: [{ type: 'Error', value: `401 ${KEY}` }] },
    });
    expect(JSON.stringify(event)).not.toContain(KEY);
    expect(event.request?.headers?.[AI_KEY_HEADER]).toBe('[REDACTED]');
    expect(event.request?.cookies).toBeUndefined();
    expect(event.request?.data).toBeUndefined();
    expect(event.request?.headers?.['user-agent']).toBe('x');
  });
});
