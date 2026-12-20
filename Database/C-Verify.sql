select case when to_regclass('yca.v6_policy') is not null
and not has_function_privilege('authenticated','public.yca_manage_v5_internal(bigint,jsonb,text)','execute')
and not has_function_privilege('anon','public.yca_desk6(bigint,text)','execute')
and not has_function_privilege('anon','public.yca_family()','execute')
and has_function_privilege('authenticated','public.yca_guardian(text,text,text)','execute')
and (select count(*) from pg_trigger where tgname='record_change' and tgrelid in ('yca.v5_payments'::regclass,'yca.v5_records'::regclass,'yca.v5_adjustments'::regclass,'yca.v5_expenses'::regclass))=4
then 'PASS · V6 structure' else 'STOP' end as result;