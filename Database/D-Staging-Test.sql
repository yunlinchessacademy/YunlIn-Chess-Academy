-- EMPTY TEST PROJECT ONLY. Requires one confirmed test owner. Rolls changes back.
begin;
do $test$
declare owner_id uuid; a jsonb; d jsonb; ok boolean:=false;
begin
 select uid into strict owner_id from yca.staff where kind='admin';
 if (select revision from yca.v5_settings where id=1)<>0 or exists(select from yca.workspace) then raise exception 'Stop. Use an empty staging database.';end if;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',owner_id,'aal','aal2','role','authenticated')::text,true);
 if public.yca_role() is distinct from 'admin' then raise exception 'Missing test owner';end if;
 d:='{"students":[{"id":"demo","name":"Test","group":"T","summary":{"left":7,"paid":1200,"due":0,"used":1}}],"lessons":[{"id":"one","group":"T","title":"Private"}],"payments":[{"id":"r1","sid":"demo","fee":1200,"total":1200,"count":8}],"records":{"demoone":{"present":true,"charge":true,"status":"Present"}},"events":[],"messages":[],"expenses":[],"adjustments":[],"plans":[],"awards":[]}'::jsonb;
 d:=jsonb_set(d,'{students,0,guardian}',to_jsonb((select lower(email) from auth.users where id=owner_id)));
 a:=public.yca_manage(0,d,'Staging only');
 if (a->>'version')::int<>1 or public.yca_family()#>>'{0,lessons,0,title}' is not null then raise exception 'Check draft privacy';end if;
 begin
 perform public.yca_manage(1,jsonb_set(d,'{students,0,summary,left}','99'),'Invalid total');
 exception when others then
 if sqlerrm not like 'Balance mismatch%' then raise;end if;
 ok:=true;
 end;
 if not ok then raise exception 'Balance check failed';end if;
 d:=jsonb_set(d,'{lessons,0,release}','"Shared"');
 perform public.yca_manage(1,d,'Publish test');
 if (public.yca_family()#>>'{0,lessons,0,title}') is distinct from 'Private' then raise exception 'Missing shared lesson';end if;
 perform public.yca_guardian('demo','Test','Test only');
 perform public.yca_desk6();
 perform public.yca_view6('home');
end $test$;
select 'PASS · test records rolled back on completion' as staging;
rollback;
