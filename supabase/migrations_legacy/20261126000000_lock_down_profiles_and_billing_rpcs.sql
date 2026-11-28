-- Lock down profile writes and the SECURITY DEFINER billing RPCs.
--
-- Before this migration:
--   * "Users can update own profile" let any signed-in user UPDATE every column of
--     their own row through the public API, including credits, generations_remaining,
--     generation_count and stripe_customer_id.
--   * "Users can insert own profile" let a user INSERT their row with any balance.
--   * increment_usage, restore_usage and add_generation_balance were SECURITY DEFINER
--     and executable by PUBLIC (so by anon and authenticated), so anyone could call
--     add_generation_balance on any user id.
--   * restore_usage could refund to the wrong bucket.
--
-- After: users can only change full_name, avatar_url and updated_at on their own row.
-- Billing RPCs are executable by service_role only and pin search_path.
-- Profile creation and sync run server-side with the service role.

begin;

-- 1) Profiles: column-scoped updates only.
drop policy if exists "Users can update own profile" on public.profiles;
drop policy if exists "Users can insert own profile" on public.profiles;
drop policy if exists "Users can update own name and avatar" on public.profiles;

revoke insert, update, delete, truncate on public.profiles from anon, authenticated;
grant update (full_name, avatar_url, updated_at) on public.profiles to authenticated;

create policy "Users can update own name and avatar"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- 2) Usage RPCs. Replaced (not just altered) because the signatures change:
--    increment_usage now decides and returns the charged bucket atomically, and
--    restore_usage refunds exactly that bucket.
drop function if exists public.increment_usage(uuid, boolean);
drop function if exists public.restore_usage(uuid, boolean);

create or replace function public.increment_usage(
  row_user_id uuid,
  free_limit integer
)
returns text -- 'free' | 'generations' | 'credits' | 'none' (no balance, nothing charged)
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

-- 3) Stripe top-up RPC: keep the body, pin search_path.
alter function public.add_generation_balance(uuid, integer, text, text) set search_path = '';

-- 4) Execute rights: service_role only.
revoke execute on function public.increment_usage(uuid, integer) from public, anon, authenticated;
revoke execute on function public.restore_usage(uuid, text) from public, anon, authenticated;
revoke execute on function public.add_generation_balance(uuid, integer, text, text) from public, anon, authenticated;

grant execute on function public.increment_usage(uuid, integer) to service_role;
grant execute on function public.restore_usage(uuid, text) to service_role;
grant execute on function public.add_generation_balance(uuid, integer, text, text) to service_role;

commit;
