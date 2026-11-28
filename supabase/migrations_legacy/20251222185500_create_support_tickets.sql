-- Create support_tickets table
create table if not exists public.support_tickets (
  id uuid not null default gen_random_uuid(),
  user_id uuid references auth.users(id),
  subject text not null,
  message text not null,
  type text not null check (type in ('bug', 'support', 'feedback')),
  status text not null default 'open',
  created_at timestamp with time zone not null default now(),
  constraint support_tickets_pkey primary key (id)
);

-- RLS Policies
alter table public.support_tickets enable row level security;

-- Users can create tickets
create policy "Users can insert their own tickets"
on public.support_tickets
for insert
to authenticated
with check ( auth.uid() = user_id );

-- Users can view their own tickets (optional, for future "My Tickets" view)
create policy "Users can view their own tickets"
on public.support_tickets
for select
to authenticated
using ( auth.uid() = user_id );
