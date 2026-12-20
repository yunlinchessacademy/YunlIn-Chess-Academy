-- Read-only installation checks. Never displays addresses, messages or records.
with checks(name,ok) as (
 values
 ('Private tables with row security',(select count(*)=4 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='yca' and c.relname in ('staff','editions','workspace','mail') and c.relrowsecurity)),
 ('Private schema',not has_schema_privilege('anon','yca','USAGE') and not has_schema_privilege('authenticated','yca','USAGE')),
 ('Public website',has_function_privilege('anon','public.yca_site()','EXECUTE')),
 ('Page filtering',to_regprocedure('yca.visible(jsonb)') is not null),
 ('No anonymous editor',not has_function_privilege('anon','public.yca_edit(text,jsonb,bigint)','EXECUTE')),
 ('No anonymous coaching',not has_function_privilege('anon','public.yca_coach(bigint,jsonb)','EXECUTE')),
 ('No anonymous inbox',not has_function_privilege('anon','public.yca_inbox(bigint)','EXECUTE')),
 ('No anonymous messaging',not has_function_privilege('anon','public.yca_send(text,text,text)','EXECUTE')),
 ('Signed-in role lookup',has_function_privilege('authenticated','public.yca_role()','EXECUTE'))
)
select name,case when ok then 'PASS' else 'CHECK' end as result from checks order by name;
