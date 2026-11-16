-- Korea Trip Dashboard — database setup
-- Paste this whole file into Supabase → SQL Editor → New query → Run.
-- Then run seed.sql the same way.

-- ───────────────────────── Tables ─────────────────────────

-- One row per friend. Created automatically when someone signs up.
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  username    text unique not null,
  last_seen   timestamptz not null default now(),   -- for the unread-notification count
  created_at  timestamptz not null default now()
);

-- Every place: Food, Cafe and Shopping all live here.
create table public.visits (
  id          bigint generated always as identity primary key,
  name        text not null,
  category    text not null check (category in ('Food', 'Cafe', 'Shopping')),
  subtype     text,          -- cuisine type (Food/Cafe) or apparel type (Shopping)
  address     text,
  postal      text,
  naver_url   text,
  google_url  text,
  cost_krw    integer check (cost_krw >= 0),
  stars       numeric(2,1) check (stars between 0 and 5),
  wait_min    integer check (wait_min >= 0),
  open_time   text check (open_time  ~ '^([01][0-9]|2[0-3])[0-5][0-9]$'),   -- HHMM, 24-hour
  close_time  text check (close_time ~ '^([01][0-9]|2[0-3])[0-5][0-9]$'),   -- HHMM, 24-hour
  emoji       text,
  notes       text,
  added_by    uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now()
);

-- ★ favourites
create table public.favourites (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  visit_id    bigint not null references public.visits (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, visit_id)
);

-- Calendar slots in each person's itinerary (21-Dec-26 to 11-Jan-27).
create table public.slots (
  id          bigint generated always as identity primary key,
  owner_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  visit_id    bigint not null references public.visits (id) on delete cascade,
  day         date not null check (day between date '2026-12-21' and date '2027-01-11'),
  start_time  text not null check (start_time ~ '^([01][0-9]|2[0-3])[0-5][0-9]$'),
  duration    text not null check (duration ~ '^[0-9][0-9][0-5][0-9]$' and duration <> '0000'),
  created_at  timestamptz not null default now()
);

-- Invitations to someone else's slot.
create table public.slot_invites (
  slot_id     bigint not null references public.slots (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  status      text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at  timestamptz not null default now(),
  primary key (slot_id, user_id)
);

-- Everything that happens, for the notification bell.
create table public.activity (
  id           bigint generated always as identity primary key,
  actor_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  action       text not null,   -- new_visit | removed_visit | added_slot | removed_slot | moved_slot | invited | accepted | declined
  visit_id     bigint,
  slot_id      bigint,
  target_user  uuid references public.profiles (id) on delete cascade,  -- null = everyone
  detail       text,
  created_at   timestamptz not null default now()
);

-- ─────────────── Create a profile when someone signs up ───────────────

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, username)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1)));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────────────────── Security (row level) ─────────────────────────
-- Everyone who is logged in can SEE everything (it's a shared trip board),
-- but can only CHANGE their own things.

alter table public.profiles     enable row level security;
alter table public.visits       enable row level security;
alter table public.favourites   enable row level security;
alter table public.slots        enable row level security;
alter table public.slot_invites enable row level security;
alter table public.activity     enable row level security;

create policy "profiles: read"       on public.profiles for select to authenticated using (true);
create policy "profiles: update own" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy "visits: read"   on public.visits for select to authenticated using (true);
create policy "visits: add"    on public.visits for insert to authenticated with check (added_by = auth.uid());
create policy "visits: edit"   on public.visits for update to authenticated using (true) with check (true);
create policy "visits: remove" on public.visits for delete to authenticated
  using (added_by = auth.uid() or added_by is null);

create policy "favourites: read"   on public.favourites for select to authenticated using (true);
create policy "favourites: add"    on public.favourites for insert to authenticated with check (user_id = auth.uid());
create policy "favourites: remove" on public.favourites for delete to authenticated using (user_id = auth.uid());

create policy "slots: read"   on public.slots for select to authenticated using (true);
create policy "slots: add"    on public.slots for insert to authenticated with check (owner_id = auth.uid());
create policy "slots: edit"   on public.slots for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "slots: remove" on public.slots for delete to authenticated using (owner_id = auth.uid());

create policy "invites: read" on public.slot_invites for select to authenticated using (true);
create policy "invites: send" on public.slot_invites for insert to authenticated
  with check (exists (select 1 from public.slots s where s.id = slot_id and s.owner_id = auth.uid()));
create policy "invites: answer" on public.slot_invites for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "invites: remove" on public.slot_invites for delete to authenticated
  using (user_id = auth.uid()
         or exists (select 1 from public.slots s where s.id = slot_id and s.owner_id = auth.uid()));

create policy "activity: read" on public.activity for select to authenticated using (true);
create policy "activity: add"  on public.activity for insert to authenticated with check (actor_id = auth.uid());

-- Logged-in users may use these tables (the policies above still decide which rows).
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- ───────────────────────── Live updates ─────────────────────────
alter publication supabase_realtime
  add table public.profiles, public.visits, public.favourites,
            public.slots, public.slot_invites, public.activity;
