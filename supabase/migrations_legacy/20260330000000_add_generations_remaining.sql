-- Add unified generation balance field for one-time credit packs.
alter table public.profiles
add column if not exists generations_remaining integer default 0;

-- Backfill from legacy credits if available.
update public.profiles
set generations_remaining = coalesce(generations_remaining, credits, 0)
where generations_remaining is null or generations_remaining = 0;

alter table public.profiles
alter column generations_remaining set default 0;
