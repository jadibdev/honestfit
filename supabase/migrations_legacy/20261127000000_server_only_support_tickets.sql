-- Support tickets are written only by the server (/api/support, service role),
-- which rate-limits and sanitizes them. Before this, the "Users can insert their
-- own tickets" policy let any signed-in user insert unlimited rows straight
-- through the public API, bypassing the route's rate limit.
-- Users can still read their own tickets.

begin;

drop policy if exists "Users can insert their own tickets" on public.support_tickets;
revoke insert, update, delete, truncate on public.support_tickets from anon, authenticated;

commit;
