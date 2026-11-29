import { describe, expect, it } from 'vitest';
import { EXCEPTION_VALUE_MAX, scrubPostHogEvent, scrubPostHogProperties } from './posthog-scrub';

const KEY = 'sk-proj-abcdefghijklmnopqrstuvwxyz0123456789';

describe('scrubPostHogProperties', () => {
  it('removes key-looking strings at any depth, including deep stack frames', () => {
    const props = {
      $exception_list: [
        {
          type: 'Error',
          value: `Incorrect API key provided: ${KEY}`,
          stacktrace: { frames: [{ filename: 'route.ts', vars: { apiKey: KEY }, context_line: `const k = "${KEY}"` }] },
        },
      ],
      nested: { a: { b: { c: { d: { e: { f: { g: { h: KEY } } } } } } } },
      $current_url: `https://honestfit.vercel.app/?k=${KEY}`,
    };
    const out = JSON.stringify(scrubPostHogProperties(props));
    expect(out).not.toContain(KEY);
    expect(out).not.toContain('sk-proj');
  });

  it('redacts headers, cookies, bodies, the BYOK header and resume / job text fields', () => {
    const out = scrubPostHogProperties({
      headers: { 'x-ai-api-key': KEY },
      'x-ai-api-key': 'plain',
      cookie: 'sb-access-token=abc',
      request_body: '{"resumeText":"Jane Doe"}',
      resumeText: 'Jane Doe, 10 years of …',
      job_description: 'Senior engineer at …',
      coverLetter: 'Dear …',
      authorization: 'Basic abc',
      path: '/api/create',
    });
    expect(out).toEqual({
      headers: '[REDACTED]',
      'x-ai-api-key': '[REDACTED]',
      cookie: '[REDACTED]',
      request_body: '[REDACTED]',
      resumeText: '[REDACTED]',
      job_description: '[REDACTED]',
      coverLetter: '[REDACTED]',
      authorization: '[REDACTED]',
      path: '/api/create',
    });
  });

  it('truncates long exception messages so they cannot carry a whole resume', () => {
    const resume = 'Jane Doe '.repeat(500);
    const out = scrubPostHogProperties({
      $exception_list: [{ type: 'ZodError', value: resume }],
      $exception_message: resume,
    }) as { $exception_list: { value: string }[]; $exception_message: string };
    expect(out.$exception_list[0]!.value.length).toBeLessThan(EXCEPTION_VALUE_MAX + 20);
    expect(out.$exception_message.length).toBeLessThan(EXCEPTION_VALUE_MAX + 20);
  });

  it("keeps PostHog's own token property and does not mutate the input", () => {
    const props = { token: 'phc_public_project_key', apiKey: KEY };
    const out = scrubPostHogProperties(props);
    expect(out.token).toBe('phc_public_project_key');
    expect(props.apiKey).toBe(KEY);
  });
});

describe('scrubPostHogEvent (browser before_send)', () => {
  it('scrubs properties, $set and $set_once and passes null through', () => {
    const out = scrubPostHogEvent({ event: '$exception', properties: { msg: KEY }, $set: { password: 'x' } });
    expect(JSON.stringify(out)).not.toContain(KEY);
    expect(out?.$set).toEqual({ password: '[REDACTED]' });
    expect(scrubPostHogEvent(null)).toBeNull();
  });
});
