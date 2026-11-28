// @vitest-environment node
// Runs the real migration SQL in PGlite (WASM Postgres) against a stub of the
// Supabase roles and auth schema, then checks the access model end to end.
// This replaces `supabase start` for CI and for machines without Docker; the
// final check is still a run on a hosted staging project (docs/SELF_HOSTING.md).
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { asRole, createAuthUser, createSupabaseStub, listMigrations, readSql } from './supabase-stub';

const ALICE = '11111111-1111-4111-8111-111111111111';
const BOB = '22222222-2222-4222-8222-222222222222';
const TABLES = ['profiles', 'applications', 'purchases', 'support_tickets'];

/** Shared checks: the security posture both setup paths must end up with. */
function describeAccessModel(name: string, setup: () => Promise<PGlite>) {
  describe(name, () => {
    let db: PGlite;

    beforeAll(async () => {
      db = await setup();
      await createAuthUser(db, ALICE, 'alice@example.test');
      await createAuthUser(db, BOB, 'bob@example.test');
      // Server-side writes (service role), as /api/create and /api/support do.
      await asRole(db, 'service_role', null, async () => {
        await db.query(`update public.profiles set email = 'alice@example.test' where id = $1`, [ALICE]);
        await db.query(`insert into public.applications (user_id, job_title) values ($1, 'A job'), ($2, 'B job')`, [ALICE, BOB]);
        await db.query(
          `insert into public.support_tickets (user_id, subject, message, type) values ($1, 's', 'm', 'bug'), ($2, 's', 'm', 'bug')`,
          [ALICE, BOB]
        );
      });
    }, 60_000);

    it('creates a profile row for every new auth user', async () => {
      const { rows } = await db.query<{ id: string }>(`select id from public.profiles order by id`);
      expect(rows.map((r) => r.id)).toEqual([ALICE, BOB]);
    });

    it('enables RLS on every public table', async () => {
      const { rows } = await db.query<{ relname: string; relrowsecurity: boolean }>(
        `select relname, relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
         where n.nspname = 'public' and c.relkind = 'r'`
      );
      expect(rows.map((r) => r.relname).sort()).toEqual([...TABLES].sort());
      for (const row of rows) expect(row.relrowsecurity, row.relname).toBe(true);
    });

    it('lets a user read only their own rows', async () => {
      await asRole(db, 'authenticated', ALICE, async () => {
        for (const table of TABLES) {
          const owner = table === 'profiles' ? 'id' : 'user_id';
          const { rows } = await db.query<{ owner: string }>(`select ${owner} as owner from public.${table}`);
          for (const row of rows) expect(row.owner, table).toBe(ALICE);
        }
        const apps = await db.query(`select * from public.applications`);
        expect(apps.rows).toHaveLength(1);
      });
    });

    it('lets a user change only their name and avatar', async () => {
      await asRole(db, 'authenticated', ALICE, async () => {
        await db.query(`update public.profiles set full_name = 'Alice A', avatar_url = 'https://x.test/a.png' where id = $1`, [ALICE]);
        await expect(db.query(`update public.profiles set credits = 999 where id = $1`, [ALICE])).rejects.toThrow(/permission denied/);
        await expect(db.query(`update public.profiles set generations_remaining = 999 where id = $1`, [ALICE])).rejects.toThrow(/permission denied/);
        await expect(db.query(`update public.profiles set stripe_customer_id = 'cus_x' where id = $1`, [ALICE])).rejects.toThrow(/permission denied/);
        await expect(db.query(`insert into public.profiles (id) values (gen_random_uuid())`)).rejects.toThrow(/permission denied/);
        // RLS: Bob's row is invisible, so the update matches nothing.
        const res = await db.query(`update public.profiles set full_name = 'pwned' where id = $1`, [BOB]);
        expect(res.affectedRows).toBe(0);
      });
      const { rows } = await db.query<{ full_name: string }>(`select full_name from public.profiles where id = $1`, [BOB]);
      expect(rows[0]?.full_name).not.toBe('pwned');
    });

    it('blocks direct writes to applications, support tickets and purchases', async () => {
      await asRole(db, 'authenticated', ALICE, async () => {
        await expect(db.query(`insert into public.applications (user_id) values ($1)`, [ALICE])).rejects.toThrow(/permission denied|row-level security/);
        await expect(
          db.query(`insert into public.support_tickets (user_id, subject, message, type) values ($1, 's', 'm', 'bug')`, [ALICE])
        ).rejects.toThrow(/permission denied|row-level security/);
        await expect(
          db.query(`insert into public.purchases (user_id, stripe_session_id) values ($1, 'cs_fake')`, [ALICE])
        ).rejects.toThrow(/permission denied|row-level security/);
        await expect(db.query(`update public.applications set job_title = 'x'`)).rejects.toThrow(/permission denied/);
      });
    });

    it('gives anon no table access', async () => {
      await asRole(db, 'anon', null, async () => {
        for (const table of TABLES) {
          const attempt = db.query<Record<string, unknown>>(`select * from public.${table}`).then((r) => r.rows);
          // Either a privilege error (baseline) or zero rows through RLS (legacy).
          await expect(attempt.catch((e: Error) => e.message)).resolves.toSatisfy(
            (v: unknown) => (typeof v === 'string' && /permission denied/.test(v)) || (Array.isArray(v) && v.length === 0)
          );
        }
      });
    });

    it.each([
      [`select public.increment_usage('${ALICE}'::uuid, 3)`],
      [`select public.restore_usage('${ALICE}'::uuid, 'credits')`],
      [`select public.add_generation_balance('${ALICE}'::uuid, 100, null, null)`],
    ])('only service_role may call %s', async (sql) => {
      for (const role of ['anon', 'authenticated'] as const) {
        await asRole(db, role, role === 'authenticated' ? ALICE : null, async () => {
          await expect(db.query(sql)).rejects.toThrow(/permission denied/);
        });
      }
    });

    it('pins search_path on every SECURITY DEFINER function in public', async () => {
      const { rows } = await db.query<{ proname: string; proconfig: string[] | null }>(
        `select p.proname, p.proconfig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.prosecdef`
      );
      expect(rows.length).toBeGreaterThan(0);
      for (const row of rows) {
        expect(row.proconfig?.some((c) => c.startsWith('search_path=')), row.proname).toBe(true);
      }
    });

    it('charges and refunds the right bucket (credits mode RPCs)', async () => {
      await asRole(db, 'service_role', null, async () => {
        await db.query(`update public.profiles set generation_count = 0, generations_remaining = 1, credits = 1 where id = $1`, [BOB]);
        const charge = async () =>
          (await db.query<{ b: string }>(`select public.increment_usage($1::uuid, 1) as b`, [BOB])).rows[0]?.b;
        expect(await charge()).toBe('free');
        expect(await charge()).toBe('generations');
        expect(await charge()).toBe('credits');
        expect(await charge()).toBe('none');

        await db.query(`select public.restore_usage($1::uuid, 'credits')`, [BOB]);
        await db.query(`select public.add_generation_balance($1::uuid, 5, 'cus_123', null)`, [BOB]);
        const { rows } = await db.query<{ generation_count: number; generations_remaining: number; credits: number; stripe_customer_id: string }>(
          `select generation_count, generations_remaining, credits, stripe_customer_id from public.profiles where id = $1`,
          [BOB]
        );
        expect(rows[0]).toEqual({ generation_count: 2, generations_remaining: 5, credits: 1, stripe_customer_id: 'cus_123' });
      });
    });

    it('deleting the auth user removes their profile and applications', async () => {
      const userId = '33333333-3333-4333-8333-333333333333';
      await createAuthUser(db, userId, 'carol@example.test');
      await asRole(db, 'service_role', null, () =>
        db.query(`insert into public.applications (user_id, job_title) values ($1, 'C job')`, [userId])
      );
      // /api/account/delete-data deletes tickets first (the legacy FK has no cascade), then the user.
      await db.query(`delete from public.support_tickets where user_id = $1`, [userId]);
      await db.query(`delete from auth.users where id = $1`, [userId]);
      const left = await db.query(
        `select 1 from public.profiles where id = $1 union all select 1 from public.applications where user_id = $1`,
        [userId]
      );
      expect(left.rows).toHaveLength(0);
    });
  });
}

async function applyAll(files: string[]): Promise<PGlite> {
  const db = await createSupabaseStub();
  for (const file of files) {
    try {
      await db.exec(readSql(file));
    } catch (error) {
      throw new Error(`${file}: ${(error as Error).message}`);
    }
  }
  return db;
}

describeAccessModel('fresh project: baseline migration', () => applyAll(listMigrations('migrations')));

describeAccessModel('existing project: legacy migrations plus the lockdown migrations', async () => {
  const db = await applyAll(listMigrations('migrations_legacy'));
  // Replayed in order, the legacy init makes profiles.email NOT NULL while the later
  // trigger inserts only the id. The hosted project's profiles table predates that init
  // (CREATE TABLE IF NOT EXISTS was a no-op there), so its email column is nullable.
  // Mirror that; check it on the hosted project before relying on it (SELF_HOSTING.md).
  await db.exec(`alter table public.profiles alter column email drop not null`);
  return db;
});

describe('baseline details', () => {
  it('has exactly one migration in supabase/migrations', () => {
    expect(listMigrations('migrations')).toEqual(['migrations/20261127000100_baseline.sql']);
  });

  it('has the columns the app reads and writes', async () => {
    const db = await applyAll(listMigrations('migrations'));
    const { rows } = await db.query<{ table_name: string; column_name: string }>(
      `select table_name, column_name from information_schema.columns where table_schema = 'public'`
    );
    const columns = new Set(rows.map((r) => `${r.table_name}.${r.column_name}`));
    const used = [
      'profiles.id', 'profiles.email', 'profiles.full_name', 'profiles.avatar_url', 'profiles.updated_at',
      'profiles.generation_count', 'profiles.generations_remaining', 'profiles.credits', 'profiles.stripe_customer_id',
      'applications.id', 'applications.user_id', 'applications.job_description', 'applications.job_title',
      'applications.company_name', 'applications.resume_content', 'applications.cover_letter_content',
      'applications.analysis_data', 'applications.original_resume_text', 'applications.created_at',
      'purchases.user_id', 'purchases.stripe_session_id', 'purchases.amount_total',
      'support_tickets.user_id', 'support_tickets.subject', 'support_tickets.message', 'support_tickets.type',
    ];
    for (const column of used) expect(columns.has(column), column).toBe(true);
  });

  it('keeps the billing RPC bodies identical to the reviewed lockdown migration', () => {
    const fnBody = (sql: string, name: string) => {
      const start = sql.indexOf(`create or replace function public.${name}(`);
      const end = sql.indexOf('$$;', start);
      return sql.slice(start, end).replace(/--[^\n]*/g, '').replace(/\s+/g, ' ').trim();
    };
    const baseline = readSql('migrations/20261127000100_baseline.sql');
    const lockdown = readSql('migrations_legacy/20261126000000_lock_down_profiles_and_billing_rpcs.sql');
    for (const name of ['increment_usage', 'restore_usage']) {
      expect(fnBody(baseline, name), name).toBe(fnBody(lockdown, name));
    }
  });

  it('seeds a local demo user with a profile', async () => {
    const db = await applyAll([...listMigrations('migrations'), 'seed.sql']);
    const { rows } = await db.query<{ email: string; full_name: string }>(
      `select email, full_name from public.profiles`
    );
    expect(rows).toEqual([{ email: 'demo@honestfit.test', full_name: 'Demo User' }]);
    // Idempotent: a second run changes nothing.
    await db.exec(readSql('seed.sql'));
    expect((await db.query(`select 1 from auth.users`)).rows).toHaveLength(1);
  });
});
