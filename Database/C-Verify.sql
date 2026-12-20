-- Read only. Does not reveal private data.
select case when (select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='yca' and c.relname like 'v5\_%' and c.relrowsecurity and c.relkind='r')=13
and not has_function_privilege('anon','public.yca_manage(bigint,jsonb,text)','execute')
and not has_function_privilege('anon','public.yca_family()','execute')
and not has_function_privilege('authenticated','public.yca_coach(bigint,jsonb)','execute')
and has_function_privilege('authenticated','public.yca_manage(bigint,jsonb,text)','execute')
and has_function_privilege('authenticated','public.yca_family()','execute')
then 'PASS' else 'CHECK' end as installation,revision as v5_saves from yca.v5_settings;
