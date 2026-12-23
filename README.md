# Honestfit

**Tailor your resume to each job, without making things up.**

Honestfit is an open-source resume and cover-letter tailoring app. You upload your resume and paste a job description. It rewrites your real experience for that role, drafts a cover letter, and lists claims it added that your resume doesn't back up, so you can fix them before you send it. That list is a self-check by the same model, so it can miss things.

It's bring-your-own-key: you paste your own OpenAI (or OpenAI-compatible) API key, which is stored only in your browser and sent with each request (the server doesn't store or log it), and you pay your provider directly.

- **Live demo:** https://honestfit.vercel.app
- **Example result (no login, no key):** https://honestfit.vercel.app/example
- **Self-hosting:** [docs/SELF_HOSTING.md](docs/SELF_HOSTING.md)
- **Architecture notes:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

![From the landing page to the example result: tailored resume, honesty check, cover letter and PDF templates](docs/images/demo.gif)

![A generated application: the tailored resume, match rate, and the honesty check listing what to verify before sending](docs/images/result.png)

| Honesty check | Changes, next to your originals |
|---|---|
| ![Honesty check: claims the model added or assumed, to verify before sending](docs/images/honesty-check.png) | ![Actions taken and rewritten phrases shown next to the original wording](docs/images/changes.png) |

| Landing page | Dashboard: new application |
|---|---|
| ![Honestfit landing page](docs/images/landing.png) | ![Dashboard with the resume upload and job description form](docs/images/dashboard.png) |

_The result screenshots come from the public [example page](https://honestfit.vercel.app/example), whose candidate and company are fictional._

## Why

Most AI resume tools optimize for keyword match. That tends to produce a resume with skills you don't have, which falls apart in the first interview. Honestfit takes the opposite trade: a lower match score you can defend beats a high one you can't.

## How it works

1. Sign in (Google or LinkedIn on the demo) and add your API key in **Settings**. The app checks it with one cheap `models.list` call.
2. Upload a PDF resume and paste the job description.
3. Get a match analysis, a tailored resume (five PDF templates) and a cover letter, plus:
   - the phrases that were rewritten, next to your originals;
   - the job's requirements your resume doesn't cover;
   - an **honesty check** listing claims the model added that aren't in your resume.

## Architecture

```mermaid
flowchart LR
    subgraph Browser
        UI[Next.js UI]
        KEY[(API key in localStorage<br/>or sessionStorage)]
    end

    subgraph Server["Next.js server (Vercel or self-hosted)"]
        API["/api/analyze-match<br/>/api/create"]
        GUARD[Rate limits, locks,<br/>circuit breaker]
        REDACT[Log and Sentry<br/>redaction]
    end

    AI[OpenAI or an<br/>OpenAI-compatible API]
    DB[(Supabase<br/>Postgres + Auth, RLS)]
    REDIS[(Upstash Redis<br/>optional)]
    STRIPE[Stripe<br/>credits mode only]

    KEY -- "x-ai-api-key header, per request" --> API
    UI --> API
    API --> GUARD
    GUARD -.-> REDIS
    API -- "user's key" --> AI
    API -- "service role: save result<br/>(unless history is off)" --> DB
    UI -- "sign-in, read own rows" --> DB
    API -.-> STRIPE
    API --- REDACT
```

- The key is read from the request header for that request only. It isn't written to the database, and the logger and Sentry scrubber redact key patterns and drop the key header.
- Saved applications are inserted by the server with the service role. Users can read their own rows (row-level security) but can't insert or change them directly.
- More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Guardrails

Honestfit has two kinds of guardrails.

**Keeping the output honest:**
- The prompt tells the model not to invent employers, job titles, degrees, contact details, or hard skills that the resume doesn't support (the one exception: when a project has no title, it may give it a generic one such as "Software Engineer"). These are instructions to the model, not guarantees. When the job asks for a skill you don't have, the model is told to leave it out.
- The model then audits its own output against your original resume, and lists what it added in the honesty check. This is a check by the same model, not a separate verifier, so read the result before you send it.
- Rewritten phrases are shown next to the originals.

**Protecting the operator** (BYOK still costs the host PDF parsing, function time and storage):
- Per-IP and per-user sliding-window rate limits, and a one-generation-at-a-time lock per user (with Redis).
- On a hosted deployment, rate limiting **fails closed**: without Redis, the limited routes return 503 instead of running unlimited.
- Cheap checks run first. Auth, rate limits, the lock and the storage cap are all checked before the PDF is parsed.
- At most 50 saved applications per user, and a 5 MB upload limit.
- A circuit breaker per API key (hashed), so one failing key or provider doesn't block everyone else.
- The custom base URL must be public `https` on a hosted deployment, to block requests to internal addresses (SSRF).
- Row-level security on every table. Balance changes go through `SECURITY DEFINER` functions that only the service role can call. The schema and its access rules are tested in PGlite (WASM Postgres) as part of the unit tests.

## Self-host quickstart

You need Node.js 20.9+ and a free [Supabase](https://supabase.com) project. Everything else is optional.

```sh
git clone https://github.com/jadibdev/honestfit.git
cd honestfit
npm install
cp .env.example .env.local
```

1. In the Supabase SQL editor, run [`supabase/migrations/20261127000100_baseline.sql`](supabase/migrations/20261127000100_baseline.sql) once (or `supabase link` + `supabase db push`).
2. In `.env.local`, set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY`. Set `NEXT_PUBLIC_ENABLE_EMAIL_LOGIN=true` to sign in by magic link without setting up Google or LinkedIn.
3. In Supabase → Authentication → URL Configuration, add `http://localhost:3000/**` to the redirect URLs.
4. Run it:

   ```sh
   npm run dev   # http://localhost:3000
   ```

5. Sign in, open **Settings**, and add your API key.

Optional integrations (Upstash Redis, Sentry, PostHog, Resend, Stripe) each switch on only when their env vars are set. Self-hosters can point the base URL at a local Ollama with `ALLOW_PRIVATE_AI_BASE_URL=true`. See [docs/SELF_HOSTING.md](docs/SELF_HOSTING.md) for the full setup, including running Supabase locally with the CLI.

## Try billing in Stripe test mode

The public demo runs in `byok` mode, with no payments. The code also has an optional **credits mode** (`BILLING_MODE=credits`): the operator's OpenAI key is used, and users buy generation packs through Stripe Checkout. A third mode, `hybrid`, adds the choice of using your own key instead of buying. Try either with Stripe **test** keys first: test cards such as `4242 4242 4242 4242` work, and no real money moves.

Step-by-step setup (env vars, the webhook, and the Stripe CLI for local testing): [docs/SELF_HOSTING.md → Credits mode with Stripe test mode](docs/SELF_HOSTING.md#4-credits-mode-with-stripe-test-mode).

## Development

```sh
npx tsc --noEmit
npm run lint
npm run test:ci     # unit tests, including the database schema in PGlite
npm run build
npm run test:e2e    # Playwright (needs browsers: npx playwright install)
npm run test:evals  # opt-in LLM evals; needs OPENAI_API_KEY, costs money
```

CI runs type-check, lint, unit tests and the build, with no secrets. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Security

Please report vulnerabilities privately; see [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
