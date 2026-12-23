# Architecture

How Honestfit fits together, for contributors. For setup, see [`SELF_HOSTING.md`](SELF_HOSTING.md).

## Stack

- **Next.js 16** (App Router) on Vercel or any Node host. Server routes live in `src/app/api/*`.
- **Supabase**: Postgres (with row-level security) and Auth (Google, LinkedIn OIDC, optional email magic link).
- **An OpenAI-compatible model API**, called with the user's own key (bring-your-own-key, "BYOK") or, in the optional credits mode, with the operator's key.
- **Optional integrations**, each on only when its env vars are set (`src/lib/integrations.ts`): Upstash Redis (rate limits, locks, circuit breaker), Sentry, PostHog, Resend, Stripe.

## Request flow (BYOK mode)

1. The user saves their key in Settings (`ApiKeySettings`). It stays in the browser: `localStorage` with "Remember on this device", otherwise `sessionStorage`. `POST /api/ai/validate-key` checks it with a cheap `models.list` call.
2. On the dashboard, the browser sends the key with each request in the `x-ai-api-key` header (plus optional `x-ai-base-url` and `x-ai-model`).
3. `POST /api/analyze-match` scores the resume against the job description (default model `gpt-6-luna`).
4. `POST /api/create` runs its checks before any expensive work: config and key headers → per-IP rate limit → auth → per-user rate limit → in-flight lock → stored-applications cap → only then PDF parsing. It calls the model (default `gpt-6-luna`) and validates the JSON against `GenerateResponseSchema` (`src/lib/schemas.ts`).
5. The result is saved to `applications` with the service role (users can't insert rows directly), unless the browser sent `x-save-history: false`. Then it is returned once and kept only in `sessionStorage` (`/dashboard/result`).

The server reads the key from the header for that one request. It is not written to the database, and the logger (`src/lib/logger.ts`) and Sentry scrubber (`src/lib/sentry-scrub.ts`) redact key patterns and drop the key header. Provider errors are mapped to fixed messages (`mapAiError` in `src/lib/ai/byok.ts`), because raw provider errors can echo the key.

## Billing modes

`BILLING_MODE=byok|credits|hybrid` (`src/lib/billing-mode.ts`, default `byok`), mirrored to `NEXT_PUBLIC_BILLING_MODE` at build time.

- **byok:** only the user's key is used. No balances, no Stripe routes (they return 404), no pricing UI.
- **credits:** only the operator's `OPENAI_API_KEY` is used. `/api/create` charges through the atomic `increment_usage` RPC and refunds the same bucket with `restore_usage` on failure. Packs are sold through Stripe Checkout; the webhook calls `add_generation_balance`. All three RPCs are executable by `service_role` only.
- **hybrid:** a request that carries the user's key works as in byok and is never charged. A request without one uses the operator's key and is charged as in credits. The Stripe routes are on. When free runs or the balance run out, the dashboard offers the pack or the user's own key.

## Guardrails

Two kinds: against abuse of the operator's resources, and against the model inventing things.

**Abuse** (`src/lib/ratelimit.ts`, `src/lib/ratelimit-response.ts`, `src/lib/deployment.ts`):
- Sliding-window limits per IP and per user, for example 5 generations per user per 10 minutes. The client IP is the first `x-forwarded-for` entry, else `x-real-ip`.
- **Hosted mode fails closed:** on Vercel (or with `HOSTED_MODE=true`) and without Redis, limited routes return 503. Self-hosted without Redis allows everything and logs a warning.
- At most 50 saved applications per user (`MAX_STORED_APPLICATIONS`), a 5 MB upload limit, and (with Redis) one generation at a time per user.
- A site-wide daily cap on unpaid AI requests on the operator's key (`FREE_DAILY_CAP`, `src/lib/free-tier.ts`). Match analyses count too, unless the user has a paid balance. Over the cap, a paid balance still works; everyone else gets a 429 with the code `free_daily_cap`. It fails closed: hosted without a cap, or a cap without Redis, means no free runs. Requests on the user's own key are never counted.
- A circuit breaker per key (hashed, with Redis), so one failing key or provider never blocks everyone.
- An SSRF check on the custom base URL: public `https` only, unless a self-hoster sets `ALLOW_PRIVATE_AI_BASE_URL=true` (for a local Ollama).

**Honesty** (`src/lib/generator.ts`, `ResultsStack`):
- The system prompt forbids inventing companies, degrees, titles, contact details or hard skills the resume doesn't support.
- The model is asked to audit its own output against the original resume and list anything it added in `honesty_warnings`. The UI shows these as an "Honesty check" card. This is a prompt-level check by the same model, not an independent verifier, so the user still has to review the result.
- The results view shows the phrase changes (before and after) and the skills gap next to the documents.

## Database

One baseline migration: `supabase/migrations/20261127000100_baseline.sql`. Tables `profiles`, `applications`, `purchases`, `support_tickets`.

- RLS on every table. Users can read their own rows and update only their profile's name and avatar.
- All inserts and balance changes go through the service role on the server.
- The schema and its access model are tested in PGlite (WASM Postgres) by `supabase/test/schema.test.ts`, which is part of `npm run test:ci`.
- `supabase/migrations_legacy/` holds the old migration chain for the original hosted project only.

## Where things live

| Path | What |
|---|---|
| `src/app/api/*` | Server routes (create, analyze-match, validate-key, delete-data, support, Stripe, webhooks) |
| `src/app/example` | The public example result (fixture in `src/lib/example/`), no login or key |
| `src/lib/ai/` | BYOK header parsing, SSRF check, error mapping, redaction, browser key storage |
| `src/lib/generator.ts` | Prompt, retries with backoff, circuit breaker, schema validation |
| `src/components/credibility/` | The results view (documents, changes, gaps, honesty warnings) |
| `src/components/pdf/` | PDF rendering with `@react-pdf/renderer` |
| `src/proxy.ts` | Session refresh on each request (Next 16 "proxy", formerly middleware) |
| `scripts/run-evals.test.ts` | Opt-in LLM evals (`npm run test:evals`), not part of CI |
