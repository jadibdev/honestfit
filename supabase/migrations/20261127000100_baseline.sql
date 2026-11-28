-- Honestfit baseline schema (squashed).
--
-- One migration that builds the whole database for a NEW Supabase project:
-- tables, row level security, grants, the billing RPCs and the profile trigger,
-- including every Phase 1/2 lockdown. The history it replaces lives in
-- supabase/migrations_legacy/ (see the README there).
--
-- Do NOT apply this to a project that already ran the legacy migrations; see
-- docs/SELF_HOSTING.md ("Existing project").
--
-- Access model:
--   * Users (anon / authenticated) can only READ their own rows. The only write
--     they can make is UPDATE of full_name / avatar_url on their own profile.
--   * Everything else (profile sync, applications, support tickets, purchases,
--     balances) is written by the server with the service role, which enforces
--     rate limits, size limits and the storage cap.
--   * The SECURITY DEFINER billing RPCs are executable by service_role only and
--     pin search_path.

begin;

create extension if not exists moddatetime schema extensions;

-- ---------------------------------------------------------------------------
-- 1) Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  -- Billing (only used when BILLING_MODE=credits)
  generation_count integer not null default 0,
  generations_remaining integer not null default 0,
  credits integer not null default 0, -- legacy balance, spent after generations_remaining
  stripe_customer_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  job_title text,
  company_name text,
  job_description text,
  resume_content jsonb,
  cover_letter_content text,
  analysis_data jsonb,
  original_resume_text text,
  created_at timestamptz not null default now()
);

create index applications_user_id_created_at_idx
  on public.applications (user_id, created_at desc);

create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete cascade,
  stripe_session_id text not null unique, -- idempotency key for the Stripe webhook
  amount_total integer,
  currency text default 'usd',
  status text default 'completed',
  created_at timestamptz not null default now()
);

create index purchases_user_id_idx on public.purchases (user_id);

create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  subject text not null,
  message text not null,
  type text not null check (type in ('bug', 'support', 'feedback')),
  status text not null default 'open',
  created_at timestamptz not null default now()
);

create index support_tickets_user_id_idx on public.support_tickets (user_id);

create trigger handle_updated_at
  before update on public.profiles
  for each row execute procedure extensions.moddatetime (updated_at);

-- ---------------------------------------------------------------------------
-- 2) Table privileges. Supabase's default privileges grant ALL on new public
--    tables to anon and authenticated, so start from nothing and add back only
--    what the app needs.
-- ---------------------------------------------------------------------------

revoke all on table public.profiles, public.applications, public.purchases, public.support_tickets
  from anon, authenticated;

grant all on table public.profiles, public.applications, public.purchases, public.support_tickets
  to service_role;

grant select on table public.profiles, public.applications, public.purchases, public.support_tickets
  to authenticated;

grant update (full_name, avatar_url, updated_at) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- 3) Row level security: own rows only.
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.applications enable row level security;
alter table public.purchases enable row level security;
alter table public.support_tickets enable row level security;

create policy "Users can view own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create policy "Users can update own name and avatar"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "Users can view own applications"
  on public.applications for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can view own purchases"
  on public.purchases for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can view their own tickets"
  on public.support_tickets for select to authenticated
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- 4) Profile provisioning: every new auth user gets a profile row.
--    The OAuth callback then syncs email, name and avatar with the service role.
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created_handle_profile
  after insert on auth.users
  for each row execute procedure public.handle_new_user_profile();

-- ---------------------------------------------------------------------------
-- 5) Billing RPCs (credits mode). Called only by the server (service role).
-- ---------------------------------------------------------------------------

-- Decides and charges one generation atomically; returns the bucket charged:
-- 'free' | 'generations' | 'credits' | 'none' (no balance, nothing charged).
create or replace function public.increment_usage(
  row_user_id uuid,
  free_limit integer
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  gc integer;
  gr integer;
  cr integer;
  charged text;
begin
  select coalesce(p.generation_count, 0), coalesce(p.generations_remaining, 0), coalesce(p.credits, 0)
    into gc, gr, cr
  from public.profiles p
  where p.id = row_user_id
  for update;

  if not found then
    return 'none';
  end if;

  if gc < coalesce(free_limit, 0) then
    charged := 'free';
  elsif gr > 0 then
    charged := 'generations';
  elsif cr > 0 then
    charged := 'credits';
  else
    return 'none';
  end if;

  update public.profiles
  set
    generation_count = gc + 1,
    generations_remaining = gr - (charged = 'generations')::integer,
    credits = cr - (charged = 'credits')::integer,
    updated_at = now()
  where id = row_user_id;

  return charged;
end;
$$;

-- Refunds exactly the bucket increment_usage charged (after a failed generation).
create or replace function public.restore_usage(
  row_user_id uuid,
  charged_bucket text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if charged_bucket not in ('free', 'generations', 'credits') then
    return;
  end if;

  update public.profiles
  set
    generation_count = greatest(coalesce(generation_count, 0) - 1, 0),
    generations_remaining = coalesce(generations_remaining, 0) + (charged_bucket = 'generations')::integer,
    credits = coalesce(credits, 0) + (charged_bucket = 'credits')::integer,
    updated_at = now()
  where id = row_user_id;
end;
$$;

-- Atomic top-up from the Stripe webhook.
create or replace function public.add_generation_balance(
  row_user_id uuid,
  generations_to_add integer,
  stripe_customer text default null,
  user_email text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  safe_generations integer;
  safe_customer text;
begin
  safe_generations := greatest(coalesce(generations_to_add, 0), 0);
  safe_customer := nullif(stripe_customer, '');

  update public.profiles
  set
    generations_remaining = coalesce(generations_remaining, 0) + safe_generations,
    stripe_customer_id = coalesce(safe_customer, stripe_customer_id)
  where id = row_user_id;

  if not found then
    insert into public.profiles (id, email, generations_remaining, stripe_customer_id)
    values (row_user_id, nullif(user_email, ''), safe_generations, safe_customer)
    on conflict (id) do update
    set
      generations_remaining = coalesce(public.profiles.generations_remaining, 0) + safe_generations,
      stripe_customer_id = coalesce(safe_customer, public.profiles.stripe_customer_id);
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 6) Function privileges: service_role only (functions default to PUBLIC execute).
-- ---------------------------------------------------------------------------

revoke execute on function public.handle_new_user_profile() from public, anon, authenticated;
revoke execute on function public.increment_usage(uuid, integer) from public, anon, authenticated;
revoke execute on function public.restore_usage(uuid, text) from public, anon, authenticated;
revoke execute on function public.add_generation_balance(uuid, integer, text, text) from public, anon, authenticated;

grant execute on function public.increment_usage(uuid, integer) to service_role;
grant execute on function public.restore_usage(uuid, text) to service_role;
grant execute on function public.add_generation_balance(uuid, integer, text, text) to service_role;

commit;
