-- Applications are written only by the server (/api/create, service role), which
-- enforces input size limits and the per-user storage cap. Before this, the
-- "Users can insert own applications" policy let any signed-in user insert
-- unlimited rows of any size straight through the public API.

begin;

drop policy if exists "Users can insert own applications" on public.applications;
revoke insert, update, truncate on public.applications from anon, authenticated;

commit;
