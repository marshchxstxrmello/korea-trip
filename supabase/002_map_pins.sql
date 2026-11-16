-- Adds map-pin coordinates to every visit.
-- Run once in Supabase → SQL Editor → New query → Run (after schema.sql and seed.sql).

alter table public.visits
  add column if not exists lat double precision check (lat between -90 and 90),
  add column if not exists lng double precision check (lng between -180 and 180);
