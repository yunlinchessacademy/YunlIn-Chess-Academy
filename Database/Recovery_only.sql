-- Restores V11 role rules, removing the V12 approval gate. Only use with registration disabled and site in maintenance.
begin;
do $$ begin
execute format('create or replace function public.yca_role() returns text language plpgsql stable security definer set search_path=%L as %L','',(select prosrc from pg_proc where oid='yca.pre12()'::regprocedure));
end $$;
commit;
