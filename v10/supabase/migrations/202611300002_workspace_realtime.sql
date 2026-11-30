-- Mission OS V10 · enable realtime change notifications for private workspace rows.
-- Apply after 202611300001_private_workspaces.sql.
-- Realtime events are notifications only; clients must never auto-replace local data.

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'user_workspaces'
  ) then
    alter publication supabase_realtime add table public.user_workspaces;
  end if;
end
$$;
