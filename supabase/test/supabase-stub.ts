// A minimal stand-in for the parts of a Supabase database that the migrations
// touch, so they can run in PGlite (Postgres compiled to WASM, no Docker):
// the anon / authenticated / service_role roles, Supabase's default privileges,
// the `extensions` schema, and an `auth` schema with users, identities and
// auth.uid(). It is NOT a full Supabase: no GoTrue, no PostgREST.
import { PGlite } from '@electric-sql/pglite';
import { moddatetime } from '@electric-sql/pglite/contrib/moddatetime';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { readdirSync, readFileSync } from 'fs';
import path from 'path';

export const SUPABASE_DIR = path.resolve(__dirname, '..');

const STUB_SQL = `
create role anon nologin noinherit;
create role authenticated nologin noinherit;
create role service_role nologin noinherit bypassrls;
create role supabase_auth_admin nologin noinherit;

create schema extensions;
create extension pgcrypto schema extensions;
grant usage on schema extensions to anon, authenticated, service_role;
-- Supabase roles resolve unqualified names in public, then extensions.
set search_path to "$user", public, extensions;

grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;

create schema auth;
grant usage on schema auth to anon, authenticated, service_role, supabase_auth_admin;

create table auth.users (
  instance_id uuid,
  id uuid primary key,
  aud varchar(255),
  role varchar(255),
  email varchar(255),
  encrypted_password varchar(255),
  email_confirmed_at timestamptz,
  raw_app_meta_data jsonb,
  raw_user_meta_data jsonb,
  created_at timestamptz,
  updated_at timestamptz,
  confirmation_token varchar(255),
  email_change varchar(255),
  email_change_token_new varchar(255),
  recovery_token varchar(255)
);

create table auth.identities (
  id uuid primary key default gen_random_uuid(),
  provider_id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  identity_data jsonb not null,
  provider text not null,
  last_sign_in_at timestamptz,
  created_at timestamptz,
  updated_at timestamptz,
  unique (provider_id, provider)
);

grant all on auth.users, auth.identities to supabase_auth_admin;

create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant execute on function auth.uid() to anon, authenticated, service_role;
`;

export async function createSupabaseStub(): Promise<PGlite> {
  const db = await PGlite.create({ extensions: { moddatetime, pgcrypto } });
  await db.exec(STUB_SQL);
  return db;
}

export function readSql(relativePath: string): string {
  return readFileSync(path.join(SUPABASE_DIR, relativePath), 'utf-8');
}

export function listMigrations(dir: 'migrations' | 'migrations_legacy'): string[] {
  return readdirSync(path.join(SUPABASE_DIR, dir))
    .filter((f) => f.endsWith('.sql'))
    .sort()
    .map((f) => `${dir}/${f}`);
}

/** Runs `fn` as a database role, optionally as a signed-in user (auth.uid()). */
export async function asRole<T>(
  db: PGlite,
  role: 'anon' | 'authenticated' | 'service_role' | 'supabase_auth_admin',
  userId: string | null,
  fn: () => Promise<T>
): Promise<T> {
  await db.exec(`set role ${role}`);
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [userId ?? '']);
  try {
    return await fn();
  } finally {
    await db.exec(`reset role`);
    await db.query(`select set_config('request.jwt.claim.sub', '', false)`);
  }
}

export async function createAuthUser(db: PGlite, id: string, email: string) {
  await asRole(db, 'supabase_auth_admin', null, () =>
    db.query(`insert into auth.users (id, email, aud, role) values ($1, $2, 'authenticated', 'authenticated')`, [id, email])
  );
}
