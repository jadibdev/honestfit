-- Harden profile provisioning + atomic balance top-ups for Stripe webhooks.
-- This version is schema-agnostic for legacy production databases.

-- 0) Ensure billing columns exist.
alter table public.profiles
  add column if not exists generation_count integer default 0;

alter table public.profiles
  add column if not exists credits integer default 0;

alter table public.profiles
  add column if not exists generations_remaining integer default 0;

alter table public.profiles
  add column if not exists stripe_customer_id text;

alter table public.profiles
  add column if not exists updated_at timestamp with time zone default now();

-- 1) Allow authenticated users to insert their own profile row.
do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and policyname = 'Users can insert own profile'
  ) then
    create policy "Users can insert own profile"
      on public.profiles
      for insert
      to authenticated
      with check (auth.uid() = id);
  end if;
end;
$$;

-- 2) Backfill any missing profile rows from auth.users.
insert into public.profiles (id)
select u.id
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null;

-- 3) Ensure new auth users always get a profile row.
create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id)
  values (new.id)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_handle_profile on auth.users;
create trigger on_auth_user_created_handle_profile
after insert on auth.users
for each row execute procedure public.handle_new_user_profile();

-- 4) Atomic usage deduction RPCs for generation lifecycle.
create or replace function public.increment_usage(
  row_user_id uuid,
  is_generation_deduction boolean
)
returns void
language plpgsql
security definer
as $$
begin
  update public.profiles
  set
    generation_count = coalesce(generation_count, 0) + 1,
    generations_remaining = case
      when is_generation_deduction and coalesce(generations_remaining, 0) > 0
        then generations_remaining - 1
      else coalesce(generations_remaining, 0)
    end,
    credits = case
      when is_generation_deduction and coalesce(generations_remaining, 0) <= 0 and coalesce(credits, 0) > 0
        then credits - 1
      else coalesce(credits, 0)
    end
  where id = row_user_id;
end;
$$;

create or replace function public.restore_usage(
  row_user_id uuid,
  is_generation_deduction boolean
)
returns void
language plpgsql
security definer
as $$
begin
  update public.profiles
  set
    generation_count = greatest(coalesce(generation_count, 0) - 1, 0),
    generations_remaining = case
      when is_generation_deduction and coalesce(generations_remaining, 0) > 0
        then generations_remaining + 1
      else coalesce(generations_remaining, 0)
    end,
    credits = case
      when is_generation_deduction and coalesce(generations_remaining, 0) <= 0
        then coalesce(credits, 0) + 1
      else coalesce(credits, 0)
    end
  where id = row_user_id;
end;
$$;

-- 5) Atomic credit top-up RPC for Stripe webhook processing.
create or replace function public.add_generation_balance(
  row_user_id uuid,
  generations_to_add integer,
  stripe_customer text default null,
  user_email text default null
)
returns void
language plpgsql
security definer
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
    insert into public.profiles (id, generations_remaining, stripe_customer_id)
    values (row_user_id, safe_generations, safe_customer)
    on conflict (id) do update
    set
      generations_remaining = coalesce(public.profiles.generations_remaining, 0) + safe_generations,
      stripe_customer_id = coalesce(safe_customer, public.profiles.stripe_customer_id);
  end if;
end;
$$;
