begin;
set local lock_timeout='4s';
select pg_advisory_xact_lock(1300121);
do $up$ begin
if to_regprocedure('public.yca_nine(text,text,jsonb)') is null or to_regprocedure('public.yca_studio_bridge(text,bigint,jsonb)') is null then raise exception 'Requires Academy V11 with family and Studio'; end if;
if to_regclass('yca.desk12') is null then
 if to_regprocedure('yca.pre12()') is not null or to_regclass('yca.forms121') is not null then raise exception 'Incomplete V12. Stop';end if;
execute $ddl$create table yca.desk12(
 id boolean primary key default true check(id),
 rev bigint not null default 0,
 body jsonb not null default '{"apps":{},"log":[],"queue":[],"templates":{}}'
);
alter table yca.desk12 enable row level security;
revoke all on yca.desk12 from public,anon,authenticated;
insert into yca.desk12(body)
select jsonb_build_object('apps',coalesce(jsonb_object_agg(u.id::text,jsonb_build_object(
 'state','approved','legacy',true,'email',lower(u.email),'at',now(),'revision',1)),'{}'::jsonb),
 'log','[]'::jsonb,'queue','[]'::jsonb,'templates','{}'::jsonb)
from auth.users u where u.email_confirmed_at is not null and u.deleted_at is null
and exists(select from yca.v5_links l where l.guardian=u.id and l.address=lower(u.email))
and not exists(select from yca.staff f where f.uid=u.id);
do $$ begin
if (select prolang from pg_proc where oid='public.yca_role()'::regprocedure)<>(select oid from pg_language where lanname='plpgsql')
or position('role_before9' in (select prosrc from pg_proc where oid='public.yca_role()'::regprocedure))=0 then raise exception 'Unexpected role function. Stop and review';end if;
execute format('create function yca.pre12() returns text language plpgsql stable security definer set search_path=%L as %L','',(select prosrc from pg_proc where oid='public.yca_role()'::regprocedure));
end $$;
revoke all on function yca.pre12() from public,anon,authenticated;
create or replace function public.yca_role() returns text language plpgsql stable security definer set search_path='' as $$
declare r text:=yca.pre12(); who uuid:=auth.uid();
begin
 if r='member' and not exists(select from auth.sessions where user_id=who and id::text=auth.jwt()->>'session_id') then return 'blocked';end if;
 if r='member' and not exists(select 1 from yca.desk12 t join auth.users u on u.id=who
 where t.id and u.email_confirmed_at is not null and u.deleted_at is null
 and t.body->'apps'->(who::text)->>'state'='approved'
 and t.body->'apps'->(who::text)->>'email'=lower(u.email)) then return 'guest';end if;
 return r;
end $$;$ddl$;
end if;
if to_regprocedure('yca.pre12()') is null or position('yca.pre12' in pg_get_functiondef('public.yca_role()'::regprocedure))=0 or (select count(*) from yca.desk12)<>1 then raise exception 'Unexpected registration schema';end if;
if to_regclass('yca.forms121') is null then
execute $ddl$create table yca.forms121(
 ticket uuid primary key default gen_random_uuid(), address text not null, ip_tag text not null,
 submitted timestamptz not null default now(), application jsonb not null
);
alter table yca.forms121 enable row level security;
revoke all on yca.forms121 from public,anon,authenticated;
create function public.yca_stage121(secret_key text,addr text,bucket text,payload jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare ticket_id uuid; cfg jsonb;
begin
 if not exists(select from yca.studio_store where id and bridge=secret_key and length(bridge)=64)
 or exists(select from yca.v6_policy where locked) then raise exception 'Unavailable'; end if;
 select body->'form' into cfg from yca.desk12 where id for share;
 if coalesce(cfg->>'open','true')<>'true' or coalesce(cfg->>'version','1') is distinct from payload#>>'{receipt,version}'
 or octet_length(payload::text)>32000 or length(addr)>254 or length(bucket)<>64 then raise exception 'Check form';end if;
 perform pg_advisory_xact_lock(1210001);
 delete from yca.forms121 where submitted<now()-interval '7 days';
 if (select count(*) from yca.forms121 where submitted>now()-interval '1 hour' and ip_tag=bucket)>=25
 or (select count(*) from yca.forms121 where submitted>now()-interval '1 hour' and address=addr)>=5
 or (select count(*) from yca.forms121)>2500 then raise exception 'Try later';end if;
 insert into yca.forms121(address,ip_tag,application) values(addr,bucket,payload) returning ticket into ticket_id;
 return ticket_id;
end $$;
revoke all on function public.yca_stage121(text,text,text,jsonb) from public,authenticated;
grant execute on function public.yca_stage121(text,text,text,jsonb) to anon;
-- Only the Vercel backend knows this bridge key. Never expose it to client JS.
create or replace function public.yca_desk12(secret_key text, expected bigint default null, replacement jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare who uuid:=auth.uid(); r text:=yca.pre12(); addr text; rec yca.desk12%rowtype;
begin
 if not exists(select from yca.studio_store where id and bridge=secret_key and length(bridge)=64) then raise exception 'Unavailable';end if;
 if who is null then
  if auth.role() is distinct from 'anon' then raise exception 'Unavailable';end if;
 else
  select lower(email) into addr from auth.users where id=who and deleted_at is null and email_confirmed_at is not null;
  if addr is null or r is null or r not in ('admin','member') or not exists(select from auth.sessions where user_id=who and id::text=auth.jwt()->>'session_id') then raise exception 'Verify sign-in';end if;
 end if;
 if replacement is not null then
  if jsonb_typeof(replacement->'apps') is distinct from 'object' or octet_length(replacement::text)>3500000 then raise exception 'Review storage';end if;
  update yca.desk12 set body=replacement,rev=rev+1 where id and rev=expected;
  return jsonb_build_object('saved',found);
 end if;
 select * into strict rec from yca.desk12 where id;
 return jsonb_build_object('who',who,'email',addr,'admin',r='admin','rev',rec.rev,'data',rec.body,'session',auth.jwt()->>'session_id',
 'intake',121,
 'accounts',coalesce((select jsonb_agg(jsonb_build_object('id',u.id,'email',lower(u.email))) from auth.users u where u.deleted_at is null and u.email_confirmed_at is not null and coalesce(u.banned_until,'-infinity'::timestamptz)<=now()),'[]'::jsonb),
 'staff',coalesce((select jsonb_agg(jsonb_build_object('uid',f.uid,'email',lower(u.email),'kind',f.kind,'active',u.deleted_at is null and u.email_confirmed_at is not null and coalesce(u.banned_until,'-infinity'::timestamptz)<=now())) from yca.staff f join auth.users u on u.id=f.uid),'[]'::jsonb),
 'intakeRows',coalesce((select jsonb_agg(jsonb_build_object('id',u.id,'email',lower(u.email),'form',t.application,'verified',u.email_confirmed_at))
 from yca.forms121 t join auth.users u on u.raw_user_meta_data->>'academy_ticket'=t.ticket::text and lower(u.email)=t.address
 where u.deleted_at is null and u.created_at between t.submitted and t.submitted+interval '20 minutes'
 and t.submitted>now()-interval '7 days' and not (rec.body->'apps' ? u.id::text)
 and not exists(select from yca.staff f where f.uid=u.id)),'[]'::jsonb),
 'locked',exists(select from yca.v6_policy where locked),
 'verified',case when r='admin' then (select coalesce(jsonb_agg(jsonb_build_object('id',u.id,'email',u.email,'confirmed',u.email_confirmed_at is not null,'created',u.created_at)),'[]') from auth.users u where u.deleted_at is null and not exists(select from yca.staff f where f.uid=u.id) and (rec.body->'apps'->(u.id::text)->>'email') is distinct from lower(u.email)) end);
end $$;
revoke all on function public.yca_desk12(text,bigint,jsonb) from public;
grant execute on function public.yca_desk12(text,bigint,jsonb) to anon,authenticated;$ddl$;
end if;
if to_regprocedure('public.yca_stage121(text,text,text,jsonb)') is null or position('intakeRows' in pg_get_functiondef('public.yca_desk12(text,bigint,jsonb)'::regprocedure))=0 then raise exception 'Incomplete V12.1'; end if;
end $up$;
create or replace function yca.v5_active(k jsonb) returns boolean language sql stable set search_path='' as $$
 with d as (select (now() at time zone 'Asia/Taipei')::date today)
 select coalesce(coalesce(nullif(k->>'start13','')::date,'-infinity'::date)<=today and
 case coalesce(k->>'mode','Automatic')
 when 'Grant' then nullif(k->>'grant','')::date>=today
 when 'Lifetime' then true
 when 'Complimentary' then coalesce(nullif(k->>'until','')::date,'infinity'::date)>=today
 when 'Calendar' then nullif(k->>'until','')::date>=today and (k#>>'{summary,due}')::numeric<=0 and (k#>>'{summary,left}')::int+(k#>>'{summary,used}')::int>0
 when 'Automatic' then (k#>>'{summary,left}')::int>0 and (k#>>'{summary,due}')::numeric<=0 and coalesce(nullif(k->>'until','')::date,'infinity'::date)>=today
 else false end,false) from d
$$;
create or replace function yca.visible(item jsonb) returns boolean language sql stable set search_path='' as $$
 select coalesce((item->>'audience'='public' or
 (item->>'audience'='members' and public.yca_role() in ('admin','designer')) or
 (item->>'audience'='active' and public.yca_role()='admin') or
 (item->>'audience' in ('members','active') and public.yca_role()='member' and exists(select from yca.v5_children() c where yca.v5_active(c) and coalesce(c#>>'{rules13,downloads}','Default')<>'Block')))
 and coalesce(nullif(item->>'start','')::timestamptz,'-infinity')<=now()
 and coalesce(nullif(item->>'end','')::timestamptz,'infinity')>now(),false)
$$;
do $update$ declare src text;begin
 src:=pg_get_functiondef('public.yca_nine(text,text,jsonb)'::regprocedure);
 if position('rules13' in src)=0 then
 src:=replace(src,$a$'active',yca.v5_active(s.body)$a$,$a$'active',yca.v5_active(s.body),'rules13',s.body->'rules13','until13',s.body->>'until','start13',s.body->>'start13','grant13',s.body->>'grant'$a$);
 if position('rules13' in src)=0 then raise exception 'Unexpected family bridge';end if;
 execute src;
 end if;
 src:=pg_get_functiondef('public.yca_studio_bridge(text,bigint,jsonb)'::regprocedure);
 if position('rules13' in src)=0 then
 src:=replace(src,$a$'profiles',profiles$a$,$a$'profiles',profiles,'rules13',(select coalesce(jsonb_object_agg(k.id,k.body->'rules13'),'{}'::jsonb) from yca.v5_students k where (profiles->(me::text)) ? k.id)$a$);
 if position('rules13' in src)=0 then raise exception 'Unexpected Studio bridge'; end if;
 execute src;
 end if;
 src:=pg_get_functiondef('public.yca_desk12(text,bigint,jsonb)'::regprocedure);
 if position('aal13' in src)=0 then
 src:=replace(src,$a$'intake',121$a$,$a$'intake',121,'aal13',auth.jwt()->>'aal'$a$);
 if position('aal13' in src)=0 then raise exception 'Unexpected registration bridge';end if;
 execute src;
 end if;
end $update$;
create or replace function public.yca_family() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object(
 'name',k->>'name','level',k->>'group','active',yca.v5_active(k),'until',k->>'until',
 'left',k#>'{summary,left}','due',k#>'{summary,due}',
 'lessons',case when yca.v5_active(k) and coalesce(k#>>'{rules13,Lesson}','')<>'Block' then (select jsonb_agg(jsonb_build_object('title',l.body->>'title','date',l.body->>'date','feedback',r.body->>'note',
 'status',coalesce(r.body->>'status',case when r.body is null then null when (r.body->>'present')::boolean then 'Present' else 'Absent' end),
 'scores',r.body->'scores','skills',l.body->'skills','task',case when yca.v5_active(k) and coalesce(k#>>'{rules13,Homework}','')<>'Block' then l.body->>'task' end) order by l.body->>'date' desc)
 from yca.v5_lessons l left join yca.v5_records r on r.id=(k->>'id')||l.id
 where l.body->>'release'='Shared' and coalesce(nullif(l.body->>'releaseDate','')::date,'-infinity'::date)<=(now() at time zone 'Asia/Taipei')::date and (r.id is not null or (yca.v5_active(k) and l.body->>'group'=k->>'group'))) else '[]'::jsonb end,
 'payments',(select jsonb_agg(jsonb_build_object('date',p.body->>'date','amount',p.body->'fee','count',p.body->'count','id',p.id) order by p.pos) from yca.v5_payments p where p.body->>'sid'=k->>'id' and p.body->>'voided' is null),
 'awards',(select jsonb_agg(jsonb_build_object('chapter',a.body->>'chapter','date',a.body->>'date','coach',a.body->>'coach','school',a.body->>'school','id',a.id)) from yca.v5_awards a where a.body->>'sid'=k->>'id' and yca.v5_active(k) and coalesce(k#>>'{rules13,awards}','')<>'Block' /* awards13 */)
 )),'[]'::jsonb) from yca.v5_children() k where public.yca_role()='member'
$$;
create or replace function yca.track9() returns trigger language plpgsql security definer set search_path='' as $$
declare n int; u int; prevpaid numeric;
begin
 if tg_op='DELETE' then delete from yca.nine_cycles where sid=old.id; return old;end if;
 if tg_op='UPDATE' then prevpaid:=(old.body#>>'{summary,paid}')::numeric;end if;
 n:=(new.body#>>'{summary,left}')::int;u:=(new.body#>>'{summary,used}')::int;
 insert into yca.nine_cycles as t(sid,credits,remaining,since) values(new.id,n+u,n,null)
 on conflict(sid) do update set
 cycle=case when excluded.credits>t.credits and excluded.remaining>1 then gen_random_uuid() else t.cycle end,
 since=case when excluded.remaining=t.remaining then t.since when excluded.remaining in (0,1,2) and excluded.remaining<t.remaining and excluded.credits=t.credits then now() else null end,
 paid_at=case when (new.body#>>'{summary,paid}')::numeric>prevpaid then now() when (new.body#>>'{summary,paid}')::numeric<prevpaid then null else t.paid_at end,
 credits=excluded.credits,remaining=excluded.remaining;
 return new;
end $$;
-- Prevent accidental removal of the last administrator through a normal row change.
create or replace function yca.protect_admin13() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if old.kind='admin' and (tg_op='DELETE' or new.kind is distinct from 'admin') then
 perform pg_advisory_xact_lock(1300130);
 if not exists(select 1 from yca.staff f join auth.users u on u.id=f.uid where f.kind='admin' and f.uid<>old.uid and u.email_confirmed_at is not null and u.deleted_at is null and coalesce(u.banned_until,'-infinity'::timestamptz)<=now()) then raise exception 'Keep another verified Academy administrator';end if;
 end if;
 if tg_op='DELETE' then return old;end if;
 return new;
end $$;
revoke all on function yca.protect_admin13() from public,anon,authenticated;
do $guard$ begin
 if not exists(select from pg_trigger where tgrelid='yca.staff'::regclass and tgname='protect_admin13') then
 create trigger protect_admin13 before delete or update on yca.staff for each row execute function yca.protect_admin13();
 end if;
end $guard$;
create table if not exists yca.enquiries14(
 id uuid primary key, created timestamptz not null default now(), ip text not null, digest text not null, addr text not null,
 data jsonb not null, status text not null default 'New', rev int not null default 0,
 plan jsonb not null default '{}', delivery jsonb not null default '{}', changed_by uuid, updated timestamptz
);
create index if not exists enquiry_time14 on yca.enquiries14(created);
alter table yca.enquiries14 enable row level security;
revoke all on yca.enquiries14 from public,anon,authenticated;
create or replace function public.yca_office14(secret_key text,op text,payload jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if not exists(select from yca.studio_store where id and bridge=secret_key and length(bridge)=64)
 or exists(select from yca.v6_policy where locked) or octet_length(payload::text)>40000 then raise exception 'Unavailable';end if;
 if auth.uid() is null and auth.role()='anon' then
  if op='config' then
   select jsonb_build_object('rev',d.rev,'data',jsonb_build_object(
    'office14',d.body->'office14','form',jsonb_build_object('open',coalesce(d.body#>'{form,open}','true'::jsonb))),
    'staff',coalesce((select jsonb_agg(jsonb_build_object('uid',f.uid,'email',lower(u.email),'kind',f.kind,'active',true))
     from yca.staff f join auth.users u on u.id=f.uid
     where f.kind='admin' and f.uid::text=d.body#>>'{office14,dest}' and u.deleted_at is null
      and u.email_confirmed_at is not null and coalesce(u.banned_until,'-infinity'::timestamptz)<=now()),'[]'::jsonb))
    into strict result from yca.desk12 d where d.id;
   return result;
  elsif op='submit' then
   perform pg_advisory_xact_lock(140014);
   if not exists(select from yca.desk12 where id and rev=(payload->>'rev')::bigint for share)
   or coalesce(payload#>>'{data,kind}','') not in ('contact','school','trial','waiting') then raise exception 'Refresh';end if;
   if exists(select from yca.enquiries14 where created>now()-interval '15 minutes' and digest=payload->>'digest')
   or (select count(*) from yca.enquiries14 where created>now()-interval '1 hour' and ip=payload->>'ip')>=5
   or (select count(*) from yca.enquiries14 where created>now()-interval '1 hour' and addr=payload->>'addr')>=3
   or (select count(*) from yca.enquiries14 where created>now()-interval '1 hour')>=100 then return '{"saved":false}';end if;
   insert into yca.enquiries14(id,data,ip,digest,addr) values((payload->>'id')::uuid,payload->'data',payload->>'ip',payload->>'digest',payload->>'addr');
   return '{"saved":true}';
  elsif op='delivery' then
   update yca.enquiries14 set delivery=payload->'delivery' where id=(payload->>'id')::uuid and delivery='{}';
   return jsonb_build_object('saved',found);
  end if;
 elsif public.yca_role()='admin' and exists(select from auth.sessions where user_id=auth.uid() and id::text=auth.jwt()->>'session_id') then
  if op='summary' then
   select coalesce(jsonb_agg(jsonb_build_object('status',status,'data',jsonb_build_object('kind',data->>'kind'))),'[]') into result from yca.enquiries14 where status='New';
   return result;
  elsif op='list' then
   select coalesce(jsonb_agg(to_jsonb(t) order by t.created desc,t.id),'[]') into result from
   (select id,created,rev,data,status,plan,delivery from yca.enquiries14
    where coalesce(payload->>'kind','')='' or data->>'kind'=payload->>'kind'
    order by created desc,id limit 51 offset coalesce((payload->>'skip')::integer,0)) t;
   return result;
  elsif op='edit' and payload->>'status' in ('New','In progress','Waiting','Proposed','Confirmed','Completed','Resolved','Archived') then
   update yca.enquiries14 set plan=payload->'plan',status=payload->>'status',rev=rev+1,updated=now(),changed_by=auth.uid()
    where id=(payload->>'id')::uuid and rev=(payload->>'rev')::int;
   return jsonb_build_object('saved',found);
  end if;
 end if;
 raise exception 'Denied';
end $$;
revoke all on function public.yca_office14(text,text,jsonb) from public;
grant execute on function public.yca_office14(text,text,jsonb) to anon,authenticated;
notify pgrst,'reload schema';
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

rollback;
