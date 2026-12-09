create table if not exists artworks (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 60),
  pixels text not null check (char_length(pixels) = 4096),
  events jsonb not null default '[]',
  likes int not null default 0,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists likes (
  artwork_id uuid references artworks(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  primary key (artwork_id, user_id)
);
create table if not exists reports (
  id bigserial primary key,
  artwork_id uuid references artworks(id) on delete cascade,
  reporter uuid references auth.users(id) on delete cascade,
  reason text check (char_length(reason) <= 200),
  created_at timestamptz default now()
);
create table if not exists admins (user_id uuid primary key references auth.users(id));

alter table artworks enable row level security;
alter table likes enable row level security;
alter table reports enable row level security;

create policy "read visible" on artworks for select using (not hidden or owner = auth.uid());
create policy "insert own" on artworks for insert with check (owner = auth.uid());
create policy "delete own or admin" on artworks for delete using (owner = auth.uid() or exists (select 1 from admins where user_id = auth.uid()));
create policy "admin hide" on artworks for update using (exists (select 1 from admins where user_id = auth.uid()));
create policy "read likes" on likes for select using (true);
create policy "report insert" on reports for insert with check (reporter = auth.uid());
create policy "admin read reports" on reports for select using (exists (select 1 from admins where user_id = auth.uid()));

-- Rate limit: max 10 artworks per user per hour
create or replace function limit_artworks() returns trigger language plpgsql as $$
begin
  if (select count(*) from artworks where owner = new.owner and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'rate limit exceeded';
  end if;
  return new;
end $$;
drop trigger if exists trg_limit on artworks;
create trigger trg_limit before insert on artworks for each row execute function limit_artworks();

create or replace function toggle_like(aid uuid) returns int language plpgsql security definer as $$
declare n int;
begin
  if exists (select 1 from likes where artwork_id = aid and user_id = auth.uid()) then
    delete from likes where artwork_id = aid and user_id = auth.uid();
    update artworks set likes = likes - 1 where id = aid returning likes into n;
  else
    insert into likes values (aid, auth.uid());
    update artworks set likes = likes + 1 where id = aid returning likes into n;
  end if;
  return n;
end $$;
-- To make yourself admin: insert into admins values ('<your auth.users id>');

-- API permissions (required on new Supabase projects)
grant usage on schema public to anon, authenticated;
grant select on artworks to anon, authenticated;
grant insert, update, delete on artworks to authenticated;
grant select on likes to anon, authenticated;
grant select, insert on reports to authenticated;
grant usage, select on sequence reports_id_seq to authenticated;
grant select on admins to authenticated;
grant execute on function toggle_like(uuid) to authenticated;
alter table admins enable row level security;
create policy "read own admin row" on admins for select using (user_id = auth.uid());
