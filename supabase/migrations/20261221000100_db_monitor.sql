create function public.db_monitor() returns integer
language sql stable security invoker set search_path = ''
as $$ select 1 $$;

revoke all on function public.db_monitor() from public, anon, authenticated, service_role;
grant execute on function public.db_monitor() to anon;
