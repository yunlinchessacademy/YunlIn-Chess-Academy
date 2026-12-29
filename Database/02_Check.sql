select (select count(*) from yca.v5_students) as students,
(select count(*) from yca.v5_links) as family_links,
(select count(*) from jsonb_object_keys(body->'apps')) as applications,
(select relrowsecurity from pg_class where oid='yca.desk12'::regclass)
and not has_table_privilege('anon','yca.desk12','SELECT')
and not has_table_privilege('authenticated','yca.desk12','UPDATE')
and to_regprocedure('public.yca_desk12(text,bigint,jsonb)') is not null
and position('yca.pre12' in pg_get_functiondef('public.yca_role()'::regprocedure))>0 and to_regprocedure('public.yca_stage121(text,text,text,jsonb)') is not null
and (select relrowsecurity from pg_class where oid='yca.forms121'::regclass)
and not has_table_privilege('anon','yca.forms121','SELECT')
and not has_table_privilege('authenticated','yca.forms121','INSERT') as structural_checks
from yca.desk12;
