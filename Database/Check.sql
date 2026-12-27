select case when
position('profiles' in pg_get_functiondef('public.yca_studio_bridge(text,bigint,jsonb)'::regprocedure))>0
and exists(select from yca.studio_store where length(bridge)=64 and jsonb_typeof(body)='object')
and not has_table_privilege('authenticated','yca.studio_store','UPDATE')
and not has_table_privilege('anon','yca.studio_store','SELECT')
and (select count(*) from yca.studio_store)=1 and
(select relrowsecurity from pg_class where oid='yca.studio_store'::regclass)
and not has_table_privilege('authenticated','yca.studio_store','SELECT')
and not has_function_privilege('anon','public.yca_studio_bridge(text,bigint,jsonb)','EXECUTE')
and has_function_privilege('authenticated','public.yca_studio_bridge(text,bigint,jsonb)','EXECUTE')
then 'PASS - Studio 7 structure' else 'STOP' end as result;
