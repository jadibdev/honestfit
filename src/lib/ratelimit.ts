import { Ratelimit } from '@upstash/ratelimit';
import { kv } from '@vercel/kv';
import { isKvConfigured } from '@/lib/kv';
import { isHostedMode } from '@/lib/deployment';

export type LimitResult = {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
  pending: Promise<unknown>;
};

export type Limiter = {
  limit: (identifier: string) => Promise<LimitResult>;
};

export class RateLimitUnavailableError extends Error {
  constructor() {
    super('Rate limiting is unavailable: Redis (KV_REST_API_URL / KV_REST_API_TOKEN) is not configured.');
    this.name = 'RateLimitUnavailableError';
  }
}

/** Hosted mode without Redis: refuse every request (fail closed). */
export const failClosedLimiter: Limiter = {
  async limit() {
    throw new RateLimitUnavailableError();
  },
};

/** Self-hosted without Redis: allow everything (rate limiting is optional there). */
export const allowAllLimiter: Limiter = {
  async limit() {
    return {
      success: true,
      limit: Number.MAX_SAFE_INTEGER,
      remaining: Number.MAX_SAFE_INTEGER,
      reset: Date.now() + 60_000,
      pending: Promise.resolve(),
    };
  },
};

let warnedNoKv = false;

export function createLimiter(
  limiter: ReturnType<typeof Ratelimit.slidingWindow>,
  prefix: string,
  env: { kvConfigured: boolean; hosted: boolean } = { kvConfigured: isKvConfigured(), hosted: isHostedMode() }
): Limiter {
  if (env.kvConfigured) {
    return new Ratelimit({ redis: kv, limiter, analytics: true, prefix });
  }
  if (env.hosted) {
    return failClosedLimiter;
  }
  if (!warnedNoKv) {
    warnedNoKv = true;
    console.warn(
      '\n⚠️  RATE LIMITING IS DISABLED: no Redis configured (KV_REST_API_URL / KV_REST_API_TOKEN).\n' +
        '   Fine for local or private self-hosting. Do not expose this deployment publicly without Redis.\n'
    );
  }
  return allowAllLimiter;
}

export const ipCreateRatelimit = createLimiter(
  Ratelimit.slidingWindow(20, '10 m'),
  '@upstash/ratelimit:ip:create'
);

export const userCreateRatelimit = createLimiter(
  Ratelimit.slidingWindow(5, '10 m'),
  '@upstash/ratelimit:user:create'
);

export const ipAnalyzeRatelimit = createLimiter(
  Ratelimit.slidingWindow(20, '10 m'),
  '@upstash/ratelimit:ip:analyze'
);

export const userAnalyzeRatelimit = createLimiter(
  Ratelimit.slidingWindow(20, '1 d'),
  '@upstash/ratelimit:user:analyze'
);

export const standardRatelimit = createLimiter(
  Ratelimit.slidingWindow(10, '1 m'),
  '@upstash/ratelimit:standard'
);
