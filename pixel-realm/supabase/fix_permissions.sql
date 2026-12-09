-- Run this once in Supabase SQL Editor (safe to re-run).
-- Fixes "permission denied for table artworks" (new Supabase projects don't auto-grant API access).
grant usage on schema public to anon, authenticated;
grant select on artworks to anon, authenticated;
grant insert, update, delete on artworks to authenticated;
grant select on likes to anon, authenticated;
grant select, insert on reports to authenticated;
grant usage, select on sequence reports_id_seq to authenticated;
grant select on admins to authenticated;
grant execute on function toggle_like(uuid) to authenticated;
alter table admins enable row level security;
drop policy if exists "read own admin row" on admins;
create policy "read own admin row" on admins for select using (user_id = auth.uid());
