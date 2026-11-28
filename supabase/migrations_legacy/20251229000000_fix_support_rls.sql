-- Fix Support Ticket RLS (Idempotent)

-- 1. Drop the old insecure policy if it exists
drop policy if exists "Users can insert their own tickets" on public.support_tickets;

-- 2. Create the secure policy
create policy "Users can insert their own tickets"
on public.support_tickets
for insert
to authenticated
with check ( auth.uid() = user_id );

-- 3. Drop/Recreate View Policy (Defensive)
drop policy if exists "Users can view their own tickets" on public.support_tickets;

create policy "Users can view their own tickets"
on public.support_tickets
for select
to authenticated
using ( auth.uid() = user_id );
