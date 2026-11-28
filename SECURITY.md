# Security policy

## Reporting a vulnerability

Please **don't open a public issue** for security problems. Report them privately through GitHub's private vulnerability reporting:

https://github.com/jadibdev/honestfit/security/advisories/new

Include what you found, how to reproduce it, and the impact you expect. You should get a first reply within a few days. This is a personal open-source project, so there's no bug bounty.

## Scope

In scope:
- The code in this repository.
- The hosted demo at https://honestfit.vercel.app, tested only against your own account.

Especially interesting:
- any way the user's API key could be stored, logged, or sent anywhere other than the chosen provider;
- reading or changing another user's data (RLS, grants, server routes);
- bypassing the rate limits, the storage cap, or the base URL (SSRF) check on a hosted deployment;
- getting credits without paying, in credits mode.

Out of scope: denial of service, spam, social engineering, and findings in the third-party services themselves (Supabase, Vercel, Stripe, OpenAI).

Please don't run automated scanners against the demo, and don't access other people's data. If you reach someone else's data by accident, stop and report it.

## Supported versions

Only the latest `main` is supported.

## For self-hosters

- Never set any `DEV_AUTH_BYPASS*` variable on a deployment.
- Keep `ALLOW_PRIVATE_AI_BASE_URL=false` on a public deployment.
- On a public deployment, configure Upstash Redis. Without it, hosted mode returns 503 for rate-limited routes by design.
- Use Stripe test keys unless you really intend to take payments.
