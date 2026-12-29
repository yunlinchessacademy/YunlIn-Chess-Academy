-- Only on an existing V9–11 database. Rehearse on a private clone first.
begin;
set local lock_timeout='4s';
select 'public.yca_nine(text,text,jsonb)'::regprocedure,'yca.role_before9()'::regprocedure;
create table yca.desk12(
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
end $$;
create table yca.forms121(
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
grant execute on function public.yca_desk12(text,bigint,jsonb) to anon,authenticated;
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

rollback;
