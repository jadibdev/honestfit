// @vitest-environment node
// Static checks on the security migration. They don't run SQL; they make sure
// the lockdown statements stay in place if the file is edited.
import { readFileSync } from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const sql = readFileSync(
  path.resolve(__dirname, '../../supabase/migrations_legacy/20261126000000_lock_down_profiles_and_billing_rpcs.sql'),
  'utf-8'
).toLowerCase();

describe('lock-down migration', () => {
  it('drops the full-row profile UPDATE and INSERT policies', () => {
    expect(sql).toContain('drop policy if exists "users can update own profile" on public.profiles');
    expect(sql).toContain('drop policy if exists "users can insert own profile" on public.profiles');
  });

  it('only grants column-level updates on name and avatar', () => {
    expect(sql).toContain('revoke insert, update, delete, truncate on public.profiles from anon, authenticated');
    expect(sql).toContain('grant update (full_name, avatar_url, updated_at) on public.profiles to authenticated');
  });

  it.each([
    'public.increment_usage(uuid, integer)',
    'public.restore_usage(uuid, text)',
    'public.add_generation_balance(uuid, integer, text, text)',
  ])('revokes EXECUTE on %s from public, anon and authenticated and grants service_role', (fn) => {
    expect(sql).toContain(`revoke execute on function ${fn} from public, anon, authenticated`);
    expect(sql).toContain(`grant execute on function ${fn} to service_role`);
  });

  it('pins search_path on every security definer function it defines', () => {
    const definers = sql.split('create or replace function').slice(1);
    expect(definers.length).toBeGreaterThan(0);
    for (const fn of definers) {
      expect(fn).toContain('security definer');
      expect(fn).toContain("set search_path = ''");
    }
    expect(sql).toContain("alter function public.add_generation_balance(uuid, integer, text, text) set search_path = ''");
  });
});

describe('server-only application inserts migration', () => {
  const appsSql = readFileSync(
    path.resolve(__dirname, '../../supabase/migrations_legacy/20261126000100_server_only_application_inserts.sql'),
    'utf-8'
  ).toLowerCase();

  it('removes direct inserts by users', () => {
    expect(appsSql).toContain('drop policy if exists "users can insert own applications" on public.applications');
    expect(appsSql).toContain('revoke insert, update, truncate on public.applications from anon, authenticated');
  });
});

describe('server-only support tickets migration', () => {
  const ticketsSql = readFileSync(
    path.resolve(__dirname, '../../supabase/migrations_legacy/20261127000000_server_only_support_tickets.sql'),
    'utf-8'
  ).toLowerCase();

  it('removes direct inserts by users', () => {
    expect(ticketsSql).toContain('drop policy if exists "users can insert their own tickets" on public.support_tickets');
    expect(ticketsSql).toContain('revoke insert, update, delete, truncate on public.support_tickets from anon, authenticated');
  });
});
