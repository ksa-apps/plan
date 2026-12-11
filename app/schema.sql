-- نَفَس — run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- All access goes through the server with the service-role key; RLS with no policies blocks the public anon key.

create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  phone text,
  plan text,
  status text not null default 'active',
  stripe_customer text,
  stripe_sub text unique,
  quiz jsonb not null default '{}'::jsonb,
  start_date date not null default (now() at time zone 'Asia/Riyadh')::date,
  welcomed boolean not null default false,
  last_email_day int not null default 0,
  pw_hash text,
  pw_fails int not null default 0,
  pw_locked_until timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.leads (
  vid text primary key,
  contact text,
  quiz jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.checkins (
  user_id uuid not null references public.users(id) on delete cascade,
  day date not null,
  count int not null default 0,
  triggers text[] not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

alter table public.users enable row level security;
alter table public.leads enable row level security;
alter table public.checkins enable row level security;

-- Only the server (service_role) may use these tables through the API. anon/authenticated get nothing.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.users, public.leads, public.checkins to service_role;
revoke all on public.users, public.leads, public.checkins from anon, authenticated;

-- v2 (email + password login). Safe to run on an existing database:
alter table public.users add column if not exists pw_hash text;
alter table public.users add column if not exists pw_fails int not null default 0;
alter table public.users add column if not exists pw_locked_until timestamptz;
