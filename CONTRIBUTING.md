# Contributing

Thanks for helping. Bug reports, fixes and small features are all welcome.

## Before you start

- For anything bigger than a small fix, open an issue first so we can agree on the approach.
- Security problems: don't open a public issue. See [SECURITY.md](SECURITY.md).

## Setup

Follow the quickstart in the [README](README.md#self-host-quickstart). You need Node.js 20.9+ and a Supabase project (hosted, or local with `supabase start`, which needs Docker). An API key is only needed to generate; the `/example` page works without one.

Never commit `.env.local` or any real key.

## Checks

Run these before opening a pull request. CI runs the first four, without secrets.

```sh
npx tsc --noEmit
npm run lint
npm run test:ci   # unit tests, including the database schema in PGlite
npm run build
```

Optional:
- `npm run test:e2e`: Playwright. Install browsers first with `npx playwright install`.
- `npm run test:evals`: LLM evals against a real model. Needs `OPENAI_API_KEY` and costs money, so it never runs in CI.

## Guidelines

- Keep pull requests focused: one change per PR, with tests for new behavior.
- **Never log or store the user's API key.** Log through `src/lib/logger.ts`, which redacts key patterns. Return errors through `errorResponse()` / `PublicError` (`src/lib/http-errors.ts`) instead of raw `error.message`.
- New integrations must stay optional: off unless their env vars are set (`src/lib/integrations.ts`).
- Schema changes go in a new file in `supabase/migrations/`, with tests in `supabase/test/schema.test.ts`. Keep the grants and RLS model: users read their own rows, and writes go through the server's service role.
- Don't weaken the hosted-mode guardrails (fail-closed rate limits, the base URL check, the storage cap) without discussing it in an issue first.
- Write UI copy in plain language, and don't claim anything the code doesn't do.

## Architecture

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the request flow, billing modes, guardrails and where things live.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
