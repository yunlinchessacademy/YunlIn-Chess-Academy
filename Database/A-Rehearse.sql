-- Only for an Academy V4 database. Stop editing in old windows first.
begin;
select pg_advisory_xact_lock(825318);
select 'yca.workspace'::regclass, 'yca.staff'::regclass, 'yca.editions'::regclass;
create table yca.v5_settings(id integer primary key check(id=1), revision bigint not null, body jsonb);
insert into yca.v5_settings values (1,0,null);
create table yca.v5_links(sid text primary key, guardian uuid references auth.users(id) on delete set null, address text not null);
create table yca.v5_log(rev bigint primary key, at timestamptz default now(),actor text,action text);
create table yca.v5_students(id text primary key,pos bigint not null,body jsonb not null);
create table yca.v5_lessons(id text primary key,pos bigint not null,body jsonb not null);
create table yca.v5_payments(id text primary key,pos bigint not null,body jsonb not null);
create table yca.v5_events(id text primary key,pos bigint not null,body jsonb not null);
create table yca.v5_awards(id text primary key,pos bigint not null,body jsonb not null);
create table yca.v5_messages(id text primary key,pos bigint not null,body jsonb not null);
create table yca.v5_expenses(id text primary key,pos bigint not null,body jsonb not null);
create table yca.v5_adjustments(id text primary key,pos bigint not null,body jsonb not null);
create table yca.v5_plans(id text primary key,pos bigint not null,body jsonb not null);
create table yca.v5_records(id text primary key,pos bigint not null,body jsonb not null);
alter table yca.v5_students enable row level security; revoke all on yca.v5_students from public,anon,authenticated;
alter table yca.v5_lessons enable row level security; revoke all on yca.v5_lessons from public,anon,authenticated;
alter table yca.v5_payments enable row level security; revoke all on yca.v5_payments from public,anon,authenticated;
alter table yca.v5_events enable row level security; revoke all on yca.v5_events from public,anon,authenticated;
alter table yca.v5_awards enable row level security; revoke all on yca.v5_awards from public,anon,authenticated;
alter table yca.v5_messages enable row level security; revoke all on yca.v5_messages from public,anon,authenticated;
alter table yca.v5_expenses enable row level security; revoke all on yca.v5_expenses from public,anon,authenticated;
alter table yca.v5_adjustments enable row level security; revoke all on yca.v5_adjustments from public,anon,authenticated;
alter table yca.v5_plans enable row level security; revoke all on yca.v5_plans from public,anon,authenticated;
alter table yca.v5_records enable row level security; revoke all on yca.v5_records from public,anon,authenticated;
alter table yca.v5_settings enable row level security; revoke all on yca.v5_settings from public,anon,authenticated;
alter table yca.v5_links enable row level security; revoke all on yca.v5_links from public,anon,authenticated;
alter table yca.v5_log enable row level security; revoke all on yca.v5_log from public,anon,authenticated;

-- Old workspace remains intact. Disable stale V4 saves during cutover.
revoke execute on function public.yca_coach(bigint,jsonb) from public,anon,authenticated;
create function public.yca_manage(expected bigint default null,doc jsonb default null,action text default 'Save')
returns jsonb language plpgsql security definer set search_path='' as $$
declare revno bigint; result_doc jsonb; kid jsonb; addr text; who uuid;
begin
 if public.yca_role() is distinct from 'admin' then raise exception 'Administrator only'; end if;
 select revision,body into strict revno,result_doc from yca.v5_settings where id=1 for update;
 if doc is null then
  if revno=0 then
   select data into result_doc from yca.workspace where id=1;
  else
   result_doc:=result_doc || jsonb_build_object(
   'students',coalesce((select jsonb_agg(body order by pos) from yca.v5_students),'[]'::jsonb),
   'lessons',coalesce((select jsonb_agg(body order by pos) from yca.v5_lessons),'[]'::jsonb),
   'payments',coalesce((select jsonb_agg(body order by pos) from yca.v5_payments),'[]'::jsonb),
   'events',coalesce((select jsonb_agg(body order by pos) from yca.v5_events),'[]'::jsonb),
   'awards',coalesce((select jsonb_agg(body order by pos) from yca.v5_awards),'[]'::jsonb),
   'messages',coalesce((select jsonb_agg(body order by pos) from yca.v5_messages),'[]'::jsonb),
   'expenses',coalesce((select jsonb_agg(body order by pos) from yca.v5_expenses),'[]'::jsonb),
   'adjustments',coalesce((select jsonb_agg(body order by pos) from yca.v5_adjustments),'[]'::jsonb),
   'plans',coalesce((select jsonb_agg(body order by pos) from yca.v5_plans),'[]'::jsonb),
   'records',coalesce((select jsonb_object_agg(id,body) from yca.v5_records),'{}'::jsonb));
  end if;
  return jsonb_build_object('version',revno,'data',result_doc,'log',(select coalesce(jsonb_agg(to_jsonb(t) order by t.rev desc),'[]'::jsonb) from (select * from yca.v5_log order by rev desc limit 30)t));
 end if;
 if expected is distinct from revno then raise exception 'Someone saved first. Copy unsaved changes and reload.'; end if;
 if octet_length(doc::text)>8000000 or jsonb_typeof(doc->'records') is distinct from 'object' then raise exception 'Invalid data or over 8 MB';end if;
 if jsonb_typeof(doc->'students') is distinct from 'array' then raise exception 'Missing students';end if;
 insert into yca.v5_students as dst(id,pos,body)
 select elem->>'id',ord,elem from jsonb_array_elements(doc->'students') with ordinality a(elem,ord)
 on conflict(id) do update set pos=excluded.pos,body=excluded.body where (dst.pos,dst.body) is distinct from (excluded.pos,excluded.body);
 delete from yca.v5_students d where not exists (select 1 from jsonb_array_elements(doc->'students') x where x->>'id'=d.id);
 if jsonb_typeof(doc->'lessons') is distinct from 'array' then raise exception 'Missing lessons';end if;
 insert into yca.v5_lessons as dst(id,pos,body)
 select elem->>'id',ord,elem from jsonb_array_elements(doc->'lessons') with ordinality a(elem,ord)
 on conflict(id) do update set pos=excluded.pos,body=excluded.body where (dst.pos,dst.body) is distinct from (excluded.pos,excluded.body);
 delete from yca.v5_lessons d where not exists (select 1 from jsonb_array_elements(doc->'lessons') x where x->>'id'=d.id);
 if jsonb_typeof(doc->'payments') is distinct from 'array' then raise exception 'Missing payments';end if;
 insert into yca.v5_payments as dst(id,pos,body)
 select elem->>'id',ord,elem from jsonb_array_elements(doc->'payments') with ordinality a(elem,ord)
 on conflict(id) do update set pos=excluded.pos,body=excluded.body where (dst.pos,dst.body) is distinct from (excluded.pos,excluded.body);
 delete from yca.v5_payments d where not exists (select 1 from jsonb_array_elements(doc->'payments') x where x->>'id'=d.id);
 if jsonb_typeof(doc->'events') is distinct from 'array' then raise exception 'Missing events';end if;
 insert into yca.v5_events as dst(id,pos,body)
 select elem->>'id',ord,elem from jsonb_array_elements(doc->'events') with ordinality a(elem,ord)
 on conflict(id) do update set pos=excluded.pos,body=excluded.body where (dst.pos,dst.body) is distinct from (excluded.pos,excluded.body);
 delete from yca.v5_events d where not exists (select 1 from jsonb_array_elements(doc->'events') x where x->>'id'=d.id);
 if jsonb_typeof(doc->'awards') is distinct from 'array' then raise exception 'Missing awards';end if;
 insert into yca.v5_awards as dst(id,pos,body)
 select elem->>'id',ord,elem from jsonb_array_elements(doc->'awards') with ordinality a(elem,ord)
 on conflict(id) do update set pos=excluded.pos,body=excluded.body where (dst.pos,dst.body) is distinct from (excluded.pos,excluded.body);
 delete from yca.v5_awards d where not exists (select 1 from jsonb_array_elements(doc->'awards') x where x->>'id'=d.id);
 if jsonb_typeof(doc->'messages') is distinct from 'array' then raise exception 'Missing messages';end if;
 insert into yca.v5_messages as dst(id,pos,body)
 select elem->>'id',ord,elem from jsonb_array_elements(doc->'messages') with ordinality a(elem,ord)
 on conflict(id) do update set pos=excluded.pos,body=excluded.body where (dst.pos,dst.body) is distinct from (excluded.pos,excluded.body);
 delete from yca.v5_messages d where not exists (select 1 from jsonb_array_elements(doc->'messages') x where x->>'id'=d.id);
 if jsonb_typeof(doc->'expenses') is distinct from 'array' then raise exception 'Missing expenses';end if;
 insert into yca.v5_expenses as dst(id,pos,body)
 select elem->>'id',ord,elem from jsonb_array_elements(doc->'expenses') with ordinality a(elem,ord)
 on conflict(id) do update set pos=excluded.pos,body=excluded.body where (dst.pos,dst.body) is distinct from (excluded.pos,excluded.body);
 delete from yca.v5_expenses d where not exists (select 1 from jsonb_array_elements(doc->'expenses') x where x->>'id'=d.id);
 if jsonb_typeof(doc->'adjustments') is distinct from 'array' then raise exception 'Missing adjustments';end if;
 insert into yca.v5_adjustments as dst(id,pos,body)
 select elem->>'id',ord,elem from jsonb_array_elements(doc->'adjustments') with ordinality a(elem,ord)
 on conflict(id) do update set pos=excluded.pos,body=excluded.body where (dst.pos,dst.body) is distinct from (excluded.pos,excluded.body);
 delete from yca.v5_adjustments d where not exists (select 1 from jsonb_array_elements(doc->'adjustments') x where x->>'id'=d.id);
 if jsonb_typeof(doc->'plans') is distinct from 'array' then raise exception 'Missing plans';end if;
 insert into yca.v5_plans as dst(id,pos,body)
 select elem->>'id',ord,elem from jsonb_array_elements(doc->'plans') with ordinality a(elem,ord)
 on conflict(id) do update set pos=excluded.pos,body=excluded.body where (dst.pos,dst.body) is distinct from (excluded.pos,excluded.body);
 delete from yca.v5_plans d where not exists (select 1 from jsonb_array_elements(doc->'plans') x where x->>'id'=d.id);

 insert into yca.v5_records as dst(id,pos,body)
 select key,0,value from jsonb_each(doc->'records')
 on conflict(id) do update set body=excluded.body where dst.body is distinct from excluded.body;
 delete from yca.v5_records d where not ((doc->'records') ? d.id);
 delete from yca.v5_links l where not exists(select 1 from yca.v5_students s where s.id=l.sid and lower(trim(s.body->>'guardian'))=l.address);
 for kid in select body from yca.v5_students loop
  addr:=lower(trim(kid->>'guardian'));
  if coalesce(addr,'')<>'' and not exists(select 1 from yca.v5_links l where l.sid=kid->>'id') then
   select id into who from auth.users where lower(email)=addr and deleted_at is null and email_confirmed_at is not null;
   if who is null then raise exception 'Guardian account missing or unconfirmed. Verify the address or remove the link.';end if;
   insert into yca.v5_links values(kid->>'id',who,addr);
  end if;
 end loop;
 revno:=revno+1;
 update yca.v5_settings set revision=revno,body=doc - array['students','lessons','payments','events','awards','messages','expenses','adjustments','plans','records']::text[] where id=1;
 insert into yca.v5_log(rev,actor,action) values(revno,(select email from auth.users where id=auth.uid()),left(action,160));
 return jsonb_build_object('version',revno);
end; $$;

create function yca.v5_active(k jsonb) returns boolean language sql stable set search_path='' as $$
 select case coalesce(k->>'mode','Automatic')
 when 'Grant' then coalesce(nullif(k->>'grant','')::date >= (now() at time zone 'Asia/Taipei')::date,false)
 when 'Automatic' then coalesce((k#>>'{summary,left}')::int>0 and (k#>>'{summary,due}')::numeric<=0 and
 coalesce(nullif(k->>'until','')::date,'infinity'::date)>=(now() at time zone 'Asia/Taipei')::date,false)
 else false end
$$;
create function yca.v5_children() returns setof jsonb language sql stable security definer set search_path='' as $$
 select s.body from yca.v5_students s join yca.v5_links l on l.sid=s.id
 join auth.users u on u.id=l.guardian and lower(u.email)=l.address
 where u.id=auth.uid() and u.deleted_at is null and u.email_confirmed_at is not null
 and coalesce(s.body->>'mode','Automatic')<>'Suspended'
$$;
create or replace function yca.visible(item jsonb) returns boolean language sql stable set search_path='' as $$
 select coalesce((item->>'audience'='public' or (item->>'audience'='members' and auth.uid() is not null)
 or (item->>'audience'='active' and (public.yca_role()='admin' or exists(select 1 from yca.v5_children() as linked(c) where yca.v5_active(c)))))
 and coalesce(nullif(item->>'start','')::timestamptz,'-infinity')<=now()
 and coalesce(nullif(item->>'end','')::timestamptz,'infinity')>now(),false)
$$;
create function public.yca_family() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object(
 'name',k->>'name','level',k->>'group','active',yca.v5_active(k),'until',k->>'until',
 'left',k#>'{summary,left}','due',k#>'{summary,due}',
 'lessons',(select jsonb_agg(jsonb_build_object('title',l.body->>'title','date',l.body->>'date','feedback',r.body->>'note',
 'status',coalesce(r.body->>'status',case when r.body is null then null when (r.body->>'present')::boolean then 'Present' else 'Absent' end),
 'scores',r.body->'scores','skills',l.body->'skills','task',case when yca.v5_active(k) then l.body->>'task' end) order by l.body->>'date' desc)
 from yca.v5_lessons l left join yca.v5_records r on r.id=(k->>'id')||l.id
 where r.id is not null or (yca.v5_active(k) and l.body->>'group'=k->>'group')),
 'payments',(select jsonb_agg(jsonb_build_object('date',p.body->>'date','amount',p.body->'fee','count',p.body->'count','id',p.id) order by p.pos) from yca.v5_payments p where p.body->>'sid'=k->>'id' and p.body->>'voided' is null),
 'awards',(select jsonb_agg(jsonb_build_object('chapter',a.body->>'chapter','date',a.body->>'date','coach',a.body->>'coach','school',a.body->>'school','id',a.id)) from yca.v5_awards a where a.body->>'sid'=k->>'id')
 )),'[]'::jsonb) from yca.v5_children() as linked(k)
$$;
revoke all on function yca.v5_active(jsonb),yca.v5_children(),public.yca_manage(bigint,jsonb,text),public.yca_family() from public,anon,authenticated;
grant execute on function public.yca_manage(bigint,jsonb,text),public.yca_family() to authenticated;
-- All temporary V5 test rows are rolled back before completing this step.
do $test$
declare
 operator_id uuid;
 fake uuid:=gen_random_uuid();
 snapshot jsonb;
 fixture jsonb:='{"students":[{"id":"test","name":"Practice","group":"Level","notes":"private-test","summary":{"left":6,"due":0}}],"payments":[],"expenses":[],"adjustments":[],"lessons":[],"messages":[],"events":[],"records":{},"awards":[],"plans":[]}';
begin
 select s.uid into operator_id from yca.staff s join auth.users u on u.id=s.uid
 where s.kind='admin' and u.deleted_at is null and u.email_confirmed_at is not null and u.email is not null limit 1;
 if operator_id is null then raise exception 'No confirmed V4 administrator found. Check your Academy project.';end if;
 begin
  perform set_config('request.jwt.claim.sub',operator_id::text,true);
  if public.yca_role() is distinct from 'admin' then raise exception 'Admin role lookup failed';end if;
  fixture:=jsonb_set(fixture,'{students,0,guardian}',to_jsonb((select email from auth.users where id=operator_id)));
  perform public.yca_manage(0,fixture,'V5 temporary test');
  snapshot:=public.yca_manage();
  if snapshot#>>'{data,students,0,name}' is distinct from 'Practice' then raise exception 'Record round trip failed';end if;
  if public.yca_family()#>>'{0,active}' is distinct from 'true' or public.yca_family()::text like '%private-test%' then raise exception 'Family projection failed';end if;
  if yca.visible('{"audience":"active"}'::jsonb) is not true then raise exception 'Active access failed';end if;
  perform set_config('request.jwt.claim.sub',fake::text,true);
  if public.yca_family() is distinct from '[]'::jsonb or yca.visible('{"audience":"active"}'::jsonb) is not false then raise exception 'Unlinked user test failed';end if;
  begin
   perform public.yca_manage();
   raise exception 'Staff guard test failed';
  exception when raise_exception then
   if sqlerrm<>'Administrator only' then raise;end if;
  end;
  raise exception using errcode='YA501',message='Discard temporary test data';
 exception when sqlstate 'YA501' then null;
 end;
 if exists(select 1 from yca.v5_students) or exists(select 1 from yca.v5_log) or (select revision from yca.v5_settings)<>0 then raise exception 'Fixture cleanup failed';end if;
end;
$test$;
rollback;
select 'REHEARSAL PASSED' as result;
