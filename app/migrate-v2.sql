-- نَفَس v2: email + password login. Run once in Supabase SQL Editor.
alter table public.users add column if not exists pw_hash text;
alter table public.users add column if not exists pw_fails int not null default 0;
alter table public.users add column if not exists pw_locked_until timestamptz;
