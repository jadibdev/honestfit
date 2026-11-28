import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { standardRatelimit } from '@/lib/ratelimit';
import { enforceRateLimit } from '@/lib/ratelimit-response';
import { createAiClient, mapAiError, readUserAiConfig } from '@/lib/ai/byok';
import { safeErrorMessage } from '@/lib/ai/redact';

export const runtime = 'nodejs';

/**
 * Checks a user-supplied key with a cheap `models.list` call.
 * The key arrives in a request header and is never stored or logged.
 */
export async function POST(req: Request) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const limited = await enforceRateLimit(
    standardRatelimit,
    `validate-key:${user.id}`,
    (w) => `Too many attempts. Please wait ${w}.`
  );
  if (limited) return limited;

  const result = readUserAiConfig(req.headers);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  try {
    const page = await createAiClient(result.config).models.list({
      signal: AbortSignal.timeout(10_000),
    });
    const models = page.data.map((m) => m.id).slice(0, 200);
    return NextResponse.json({ ok: true, modelCount: models.length, models });
  } catch (error) {
    console.warn('Key validation failed:', safeErrorMessage(error));
    const mapped = mapAiError(error);
    return NextResponse.json({ ok: false, error: mapped.error }, { status: mapped.status });
  }
}
