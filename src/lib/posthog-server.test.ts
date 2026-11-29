import { gunzipSync } from 'node:zlib';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { captureServerException, resetPostHogServerForTests } from './posthog-server';

const KEY = 'sk-proj-abcdefghijklmnopqrstuvwxyz0123456789';

async function bodyText(init: RequestInit | undefined): Promise<string> {
  const body = init?.body;
  if (typeof body === 'string') return body;
  const bytes = Buffer.from(body instanceof Blob ? await body.arrayBuffer() : (body as ArrayBuffer));
  return bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes).toString('utf8') : bytes.toString('utf8');
}

describe('captureServerException', () => {
  const fetchMock = vi.fn(async (..._args: unknown[]) => new Response('{"status":1}', { status: 200 }));

  beforeEach(() => {
    resetPostHogServerForTests();
    fetchMock.mockClear();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('does nothing when PostHog is not configured', async () => {
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_KEY', '');
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_HOST', '');
    await captureServerException(new Error('boom'), { source: 'test' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends the exception with the key, query string and request data stripped', async () => {
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_KEY', 'phc_test');
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_HOST', 'https://posthog.example');
    await captureServerException(new Error(`Incorrect API key provided: ${KEY}`), {
      source: 'onRequestError',
      path: `/api/create?key=${KEY}`,
      method: 'POST',
    });

    expect(fetchMock).toHaveBeenCalled();
    const sent = (await Promise.all(fetchMock.mock.calls.map(([, init]) => bodyText(init as RequestInit)))).join('\n');
    expect(sent).toContain('$exception');
    expect(sent).toContain('/api/create');
    expect(sent).not.toContain(KEY);
    expect(sent).not.toContain('sk-proj');
    for (const [url] of fetchMock.mock.calls) expect(String(url)).not.toContain('sk-proj');
  });

  it('never throws when PostHog is unreachable', async () => {
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_KEY', 'phc_test');
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_HOST', 'https://posthog.example');
    fetchMock.mockRejectedValue(new Error('network down'));
    await expect(captureServerException(new Error('boom'), { source: 'test' })).resolves.toBeUndefined();
  });
});
