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
and not has_table_privilege('authenticated','yca.forms121','INSERT') and position('start13' in pg_get_functiondef('yca.v5_active(jsonb)'::regprocedure))>0
and position('rules13' in pg_get_functiondef('public.yca_studio_bridge(text,bigint,jsonb)'::regprocedure))>0
and position('rules13' in pg_get_functiondef('public.yca_nine(text,text,jsonb)'::regprocedure))>0
and position('awards13' in pg_get_functiondef('public.yca_family()'::regprocedure))>0
and not yca.v5_active('{"mode":"Paused","summary":{"left":8,"due":0}}')
and not yca.v5_active('{"mode":"Automatic","summary":{"left":0,"due":0}}')
and not yca.v5_active('{"mode":"Automatic","until":"2001-01-01","summary":{"left":8,"due":0}}')
and not yca.v5_active('{"mode":"Automatic","summary":{"left":8,"due":10}}')
and yca.v5_active('{"mode":"Automatic","summary":{"left":8,"due":0}}')
and yca.v5_active('{"mode":"Lifetime"}') 
and to_regprocedure('public.yca_office14(text,text,jsonb)') is not null
and (select relrowsecurity from pg_class where oid='yca.enquiries14'::regclass)
and not has_table_privilege('authenticated','yca.enquiries14','SELECT')
and not has_table_privilege('anon','yca.enquiries14','INSERT') as structural_checks
from yca.desk12;
