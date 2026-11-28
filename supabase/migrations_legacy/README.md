# Legacy migrations

This is the migration history of the original hosted project. It's kept for
reference and for that one project only.

**New projects don't use these files.** They apply the single squashed baseline in
[`../migrations/`](../migrations/), which builds the same final schema in one step
(see [`docs/SELF_HOSTING.md`](../../docs/SELF_HOSTING.md)).

## Why they were replaced

- Several of them redefine the same functions, and one was edited after it had
  already been applied.
- They don't build a working database from scratch on their own. The first table
  came from ad-hoc SQL-editor scripts, and replayed in order the init migration
  makes `profiles.email` `NOT NULL` while the later profile trigger inserts only
  the id.
- The security fixes (column-scoped profile updates, service-role-only RPCs,
  server-only inserts) arrived as later patches. The baseline has them from the start.

## The existing hosted project

The existing hosted project already ran everything here up to `20260401000002`.
It still needs the three lockdown migrations, in order:

1. `20261126000000_lock_down_profiles_and_billing_rpcs.sql` (Phase 1)
2. `20261126000100_server_only_application_inserts.sql` (Phase 1)
3. `20261127000000_server_only_support_tickets.sql` (Phase 2)

Apply them with the SQL editor. **Never apply the baseline to that project.**
The steps and checks are in [`docs/SELF_HOSTING.md`](../../docs/SELF_HOSTING.md#existing-project).

`supabase/test/schema.test.ts` replays this whole folder in PGlite and checks that
it ends with the same access model as the baseline.
