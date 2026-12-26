-- Mission OS V10 · private single-owner workspace storage
-- Run this migration in the Supabase SQL Editor for your own project.
-- Never put a Supabase service_role key in the browser or VITE_ variables.

create table if not exists public.user_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint user_workspaces_payload_object check (jsonb_typeof(payload) = 'object')
);

alter table public.user_workspaces enable row level security;

-- Remove any broad policies from an earlier manual setup before applying these.
drop policy if exists "Users can read their own workspace" on public.user_workspaces;
drop policy if exists "Users can create their own workspace" on public.user_workspaces;
drop policy if exists "Users can update their own workspace" on public.user_workspaces;
drop policy if exists "Users can delete their own workspace" on public.user_workspaces;

create policy "Users can read their own workspace"
  on public.user_workspaces for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their own workspace"
  on public.user_workspaces for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own workspace"
  on public.user_workspaces for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own workspace"
  on public.user_workspaces for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on table public.user_workspaces from anon;
grant select, insert, update, delete on table public.user_workspaces to authenticated;

create index if not exists user_workspaces_updated_at_idx
  on public.user_workspaces (updated_at desc);

