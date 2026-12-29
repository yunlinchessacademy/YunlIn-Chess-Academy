select case
when to_regclass('yca.forms121') is not null then '12.1 present - verify only'
when to_regclass('yca.desk12') is not null and to_regprocedure('yca.pre12()') is not null then 'Use D only - original V12'
when to_regprocedure('public.yca_nine(text,text,jsonb)') is not null and to_regclass('yca.desk12') is null then 'V11 family database - use A then B'
else 'STOP - check database prerequisites' end as route;