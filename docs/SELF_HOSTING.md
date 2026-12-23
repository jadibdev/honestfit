# Self-hosting

Honestfit needs two things to run: a **Supabase project** and **each user's own
OpenAI-compatible API key**, which users enter in Settings. Everything else
(Sentry, PostHog, Resend email, Upstash Redis, Stripe) is optional and switches on
only when its environment variables are set. See [`.env.example`](../.env.example).
At startup the server logs which integrations are enabled.

## 1. Database

The schema lives in one squashed migration,
[`supabase/migrations/20261127000100_baseline.sql`](../supabase/migrations/20261127000100_baseline.sql).
It contains the tables, row level security, grants, the billing RPCs and the
profile trigger. Pick the path that matches your project.

### Fresh project (hosted Supabase)

1. Create a project at [supabase.com](https://supabase.com).
2. Apply the baseline, using either method:
   - **SQL editor:** paste the whole baseline file and run it once.
   - **CLI:** `supabase link --project-ref <ref>`, then `supabase db push`.
     This doesn't need Docker. It records the baseline in the migration history,
     so future migrations apply on top of it.
3. Don't run `supabase/seed.sql` on a hosted project. It creates a demo login
   with a published password.

### Fresh project (local, Supabase CLI)

This path needs Docker.

```sh
supabase start      # runs the baseline, then seed.sql
```

- Studio: http://127.0.0.1:54323
- Email catcher: http://127.0.0.1:54324
- Seeded login: `demo@honestfit.test` / `honestfit-local`. Set
  `NEXT_PUBLIC_ENABLE_EMAIL_LOGIN=true` to see the email form.
- Settings come from [`supabase/config.toml`](../supabase/config.toml).

Put the URL and keys that `supabase start` prints into `.env.local`.

### Existing project

An existing project is one that already ran the files in
[`supabase/migrations_legacy/`](../supabase/migrations_legacy/), such as the
original hosted project. **Do not apply the baseline to it.** Apply only the
lockdown migrations it's missing, in order, in the SQL editor:

1. `supabase/migrations_legacy/20261126000000_lock_down_profiles_and_billing_rpcs.sql`
2. `supabase/migrations_legacy/20261126000100_server_only_application_inserts.sql`
3. `supabase/migrations_legacy/20261127000000_server_only_support_tickets.sql`

Each file is wrapped in a transaction, so a failed file changes nothing.

**Deploy order:** in `BILLING_MODE=credits`, the current code calls the new RPC
signatures from migration 1. Apply migration 1 before or together with that
deploy. In `byok` mode the code never calls them.

After applying, check (in the SQL editor):

```sql
-- false for both roles
select has_function_privilege('anon', 'public.add_generation_balance(uuid,integer,text,text)', 'execute'),
       has_function_privilege('authenticated', 'public.increment_usage(uuid,integer)', 'execute');

-- no INSERT/UPDATE policy left for users on these tables
select tablename, policyname, cmd from pg_policies
where schemaname = 'public' and tablename in ('profiles', 'applications', 'support_tickets', 'purchases');

-- email must be nullable: the profile trigger inserts only the id
select is_nullable from information_schema.columns
where table_schema = 'public' and table_name = 'profiles' and column_name = 'email';
```

Then, signed in as a normal user in the app:
- changing your name in Settings still works;
- a login still creates or updates your profile (via `/auth/callback`);
- submitting a support ticket still works (the server now inserts it).

If you want the CLI to manage this project later, mark the baseline as already
applied so `db push` never runs it:
`supabase migration repair --status applied 20261127000100`.

### What the baseline changes compared with the legacy chain

The access model is the same, but the baseline is stricter or cleaner in a few places:

- `anon` has no table privileges at all, and `authenticated` has `SELECT` only,
  plus `UPDATE (full_name, avatar_url, updated_at)` on `profiles`. Legacy still
  grants some unused privileges (for example `DELETE`) that RLS blocks.
- `support_tickets.user_id` cascades on user deletion. The app deletes tickets
  first anyway.
- The unused legacy columns `tier`, `is_pro`, `is_lifetime` and `last_reset_date`
  are gone. `profiles.email` is nullable, and the billing counters are `NOT NULL DEFAULT 0`.
- The profile trigger stores the email too, and every `SECURITY DEFINER` function
  uses `search_path = ''`.

### How the SQL is tested without Docker

`npm run test:ci` includes `supabase/test/schema.test.ts`. It runs the baseline
(and, separately, the whole legacy chain) in [PGlite](https://pglite.dev) (Postgres
compiled to WASM) against a small stub of Supabase's roles and `auth` schema. It
checks that:
- RLS is on for every table;
- users can only read their own rows and change only their name and avatar;
- users can't write applications, tickets or purchases directly;
- only `service_role` can call the billing RPCs, and they charge and refund correctly;
- deleting a user cascades.

The stub isn't a full Supabase, so do a final check on a real (staging) project.

## 2. Auth

The app signs in through Supabase Auth with Google, LinkedIn (OIDC) and,
optionally, an email magic link (`NEXT_PUBLIC_ENABLE_EMAIL_LOGIN=true`).
All three return to `<site>/auth/callback`, unless you set up the direct Google
sign-in below.

In the Supabase dashboard, under Authentication → URL Configuration:
- **Site URL:** your app's URL.
- **Redirect URLs:** `<your app>/**` and `http://localhost:3000/**`.

Under Sign In / Providers, enable the providers you use. The provider consoles
(Google Cloud, LinkedIn) get Supabase's callback URL,
`https://<ref>.supabase.co/auth/v1/callback`, not the app's.

### Show your own domain on Google's sign-in screen (optional)

Until Google has verified your app's branding, its sign-in screen names the
domain it returns to. With the setup above, that's `<ref>.supabase.co`. To show
your own domain:

1. In the Google OAuth client, add the redirect URI
   `<your app>/auth/google/callback`.
2. In Supabase, under Sign In / Providers → Google, make sure the client ID is
   listed in **Client IDs**.
3. Set `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET` and
   `NEXT_PUBLIC_SITE_URL` (your app's URL), then rebuild.

To go back to Supabase's flow, remove the two `GOOGLE_OAUTH_*` variables and
rebuild.

## 3. App

```sh
cp .env.example .env.local   # fill in the Supabase URL and keys
npm install
npm run dev
```

Required: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and
`SUPABASE_SECRET_KEY`. The legacy anon and service-role keys also work.

Optional, each one off until set:

| Integration | Variables | What it does |
|---|---|---|
| Upstash Redis | `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Rate limits, generation lock, per-key circuit breaker. **Required when `HOSTED_MODE` is on**, which is the default on Vercel. Without it, every limited route returns 503. |
| Sentry | `NEXT_PUBLIC_SENTRY_DSN` (+ `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT` for source maps) | Error monitoring. Never sends AI keys, cookies, headers or bodies. |
| PostHog | `NEXT_PUBLIC_POSTHOG_KEY` (project API key, `phc_…`), `NEXT_PUBLIC_POSTHOG_HOST` (e.g. `https://us.i.posthog.com`) | Product analytics and error tracking: browser exceptions, server errors from Next's `onRequestError`, and 500s from `errorResponse`. Every event goes through [`posthog-scrub.ts`](../src/lib/posthog-scrub.ts): no AI keys, cookies, headers, bodies or resume/job text; exception messages are cut to 300 characters. Session replay is off and clicked-element text is masked. To test, call `/api/monitoring/test-error` with `Authorization: Bearer $CRON_SECRET` (404 otherwise). |
| Resend | `RESEND_API_KEY`, `EMAIL_FROM` (+ `ADMIN_EMAIL`) | Welcome email and support-ticket notifications. |
| Keep-alive cron | `CRON_SECRET` | Vercel Cron calls `/api/cron/keep-alive` daily ([`vercel.json`](../vercel.json)) with a head-only database read, so a free Supabase project doesn't pause after about 7 idle days. Crons run on production deployments only. Without the secret the route returns 503. |
| Stripe | `BILLING_MODE=credits`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `OPENAI_API_KEY` | Credits mode: the operator's key, packs sold through Stripe. Use test keys. See [section 4](#4-credits-mode-with-stripe-test-mode). |

**Uptime check.** `GET /api/health` needs no auth: it runs a head-only database
read and returns `{ "ok": true }`, or a bare 503 when the database is unreachable
or Supabase isn't configured. [`.github/workflows/health-check.yml`](../.github/workflows/health-check.yml)
probes it and the homepage every 15 minutes and opens one `production-down` issue
on failure, closing it on recovery. In a fork, change `SITE` in that file.
GitHub disables scheduled workflows after 60 days without repository activity.

## 4. Credits mode with Stripe test mode

Credits mode (`BILLING_MODE=credits`) is optional and off by default. In it, the
server uses **your** `OPENAI_API_KEY` for every user (a key a user sends is
ignored), each new user gets 10 free generations, and users buy packs through
Stripe Checkout: 250 for $5 (`src/lib/config.ts`). The price is created inline
per checkout session, so you don't create products or prices in Stripe.

Run it with Stripe **test** keys only. Test mode moves no real money; pay with
the test card `4242 4242 4242 4242`, any future expiry date and any CVC.

**It spends your OpenAI key.** Use a separate OpenAI project with a hard monthly
budget, and keep the rate limits on (Redis), because every signup gets free
generations.

### What the code needs

| Variable | Value |
|---|---|
| `BILLING_MODE` | `credits`. It's copied to `NEXT_PUBLIC_BILLING_MODE` **at build time**, so redeploy after changing it. |
| `OPENAI_API_KEY` | The operator key from the budget-capped OpenAI project |
| `FREE_DAILY_CAP` | Unpaid AI requests allowed per UTC day across the whole site. One application uses two (a match analysis and a generation). Needs Redis. On a hosted deployment, users get no free runs until it's set; self-hosted without it, there's no cap. |
| `FREE_GENERATIONS` | Optional. Free generations per user, default 10. Redeploy after changing it. |
| `STRIPE_SECRET_KEY` | `sk_test_…` (Stripe dashboard in test mode → Developers → API keys) |
| `STRIPE_WEBHOOK_SECRET` | `whsec_…` from the webhook endpoint or `stripe listen` (below) |
| `NEXT_PUBLIC_SITE_URL` | The URL users return to after checkout: `success_url`, `cancel_url` and the billing portal's `return_url` are built from it. Without it they point at `http://localhost:3000`. |
| Supabase | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` (the webhook writes balances with the secret key) |
| Redis | `KV_REST_API_URL` and `KV_REST_API_TOKEN`. Required on Vercel unless `HOSTED_MODE=false`, and strongly recommended here because the operator key is spent. |

`NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` in `.env.example` isn't read by the code
(checkout is a redirect to Stripe), so it can stay empty.

With `BILLING_MODE=credits` but no Stripe keys, the Stripe routes return 503
"Payments are not configured"; in `byok` mode they return 404.

The database needs the baseline migration (or, on an old project, the lockdown
migrations): `increment_usage`, `restore_usage` and `add_generation_balance`
with the current signatures.

### Locally, with the Stripe CLI

```sh
stripe login                                   # pick the test-mode account
stripe listen --forward-to localhost:3000/api/webhooks/stripe
# copy the printed whsec_… into STRIPE_WEBHOOK_SECRET in .env.local
npm run dev
```

The Stripe CLI is a single binary, no Docker needed.

### On a Vercel preview deployment

This is the plan for the credits demo (plan item 18). Nothing in Stripe or
Vercel is created by the code; do these by hand.

1. **Pick a stable URL.** Vercel gives each branch a stable alias:
   `https://<project>-git-<branch>-<team>.vercel.app`. Use a dedicated branch
   (for example `credits-demo`) so the URL doesn't change between deploys.
2. **Supabase:** use the staging project, never production. Add the preview
   URL pattern to Authentication → URL Configuration → Redirect URLs (staging
   already has `https://*-jadibdevs-projects.vercel.app/**`).
3. **Stripe (test mode) → Developers → Webhooks → Add endpoint:**
   - URL: `https://<preview alias>/api/webhooks/stripe`
   - Event: `checkout.session.completed` (the only event the code handles)
   - Copy the signing secret (`whsec_…`).
4. **Stripe (test mode) → Settings → Billing → Customer portal:** save the
   default configuration once, so `/api/stripe/portal` can open it. Note that
   the portal only opens for users whose profile has a `stripe_customer_id`,
   which each purchase saves. Every purchase creates a new Stripe customer, so
   the portal shows only the latest one.
5. **Vercel → Settings → Environment Variables**, scope **Preview**, and
   limited to the demo branch:
   - `BILLING_MODE=credits`
   - `OPENAI_API_KEY` (budget-capped project) and `FREE_DAILY_CAP`
   - `STRIPE_SECRET_KEY=sk_test_…`, `STRIPE_WEBHOOK_SECRET=whsec_…`
   - `NEXT_PUBLIC_SITE_URL=https://<preview alias>`
   - the staging Supabase variables, and either the Redis variables or
     `HOSTED_MODE=false`
   - never `sk_live_…`, never production Supabase values, never any
     `*DEV_AUTH_BYPASS*`.
6. **Deployment Protection:** Vercel's preview protection makes Stripe's
   webhook calls fail with 401. Either turn protection off for this branch, or
   enable "Protection Bypass for Automation" and add the bypass token to the
   webhook URL as `?x-vercel-protection-bypass=<token>`. Even if the webhook
   fails, the return page (`/api/stripe/verify-session`) credits the purchase
   when the user comes back from checkout; both paths are idempotent per
   checkout session.
7. **Redeploy** the branch (env changes and `BILLING_MODE` need a new build).

### Check it

1. Sign in on the preview. The dashboard shows a balance card, Settings shows a
   billing card, and the landing page shows pricing.
2. Generate once: it uses one of the 10 free generations.
3. Buy the pack with `4242 4242 4242 4242`. You return to
   `/dashboard?success=true…` and the balance goes up by 250.
4. In Stripe test mode → Developers → Webhooks → your endpoint, the
   `checkout.session.completed` delivery shows 200. In Supabase, `purchases`
   has one row for the session.
5. Resend the same event from the Stripe dashboard. The balance doesn't change
   (duplicate sessions are ignored).
6. Optional: open the billing portal from Settings (see the note in step 4).

When done, remove `OPENAI_API_KEY` from the preview (or lower its budget), and
revoke the Stripe test webhook if you no longer need it.

### Before you take real payments

- Read `/terms` and `/privacy` in your billing mode and change them to fit you.
  They promise a full refund within 14 days if fewer than 10 of the pack's
  applications were used (`REFUND` in `src/lib/packs.ts`), and they say your AI
  key is from OpenAI.
- Set `OPERATOR_NAME` to the legal name of whoever sells the packs. The terms
  name it, and otherwise say "the project's maintainer".
- In Stripe, set a public support email or phone number and turn on emailed
  receipts for successful payments. The terms tell buyers to ask for refunds
  through the support contact on their receipt.
- A refund in Stripe doesn't change the user's balance. After refunding a pack,
  lower `generations_remaining` in the user's `profiles` row by hand.
- Check that your hosting plan allows commercial use.
