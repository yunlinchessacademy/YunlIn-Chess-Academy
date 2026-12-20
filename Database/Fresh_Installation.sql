begin;
-- Run once, only in a new Supabase Academy project.

create schema if not exists yca;
revoke all on schema yca from public, anon, authenticated;
create table yca.staff(uid uuid primary key references auth.users on delete cascade, kind text not null check(kind in ('admin','designer')));
create table yca.workspace(id int primary key check(id=1), version bigint not null, data jsonb not null);
create table yca.editions(id bigint generated always as identity primary key, created timestamptz not null default now(), editor uuid references auth.users on delete set null, live boolean not null, content jsonb not null);
create table yca.mail(id bigint generated always as identity primary key, recipient uuid not null references auth.users on delete cascade, sender uuid references auth.users on delete set null, sent timestamptz not null default now(),subject text not null, body text not null, opened timestamptz);
alter table yca.staff enable row level security;
alter table yca.workspace enable row level security;
alter table yca.editions enable row level security;
alter table yca.mail enable row level security;
create function public.yca_role() returns text language sql stable security definer set search_path='' as $$
 select coalesce((select kind from yca.staff where uid=auth.uid()),case when auth.uid() is null then 'guest' else 'member' end)
$$;
create or replace function yca.visible(item jsonb) returns boolean language sql stable set search_path='' as $$
 select coalesce((item->>'audience'='public' or (item->>'audience'='members' and auth.uid() is not null))
 and coalesce(nullif(item->>'start','')::timestamptz,'-infinity')<=now()
 and coalesce(nullif(item->>'end','')::timestamptz,'infinity')>now(),false)
$$;
revoke all on function yca.visible(jsonb) from public,anon,authenticated;
create or replace function public.yca_site() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare d jsonb; result jsonb;
begin
 select content into d from yca.editions where live order by id desc limit 1;
 if d is null then return null; end if;
 if not (d ? 'pages') then
   return jsonb_build_object('theme',d->'theme','blocks',coalesce((select jsonb_agg(b order by n) from jsonb_array_elements(d->'blocks') with ordinality x(b,n) where yca.visible(b)),'[]'::jsonb));
 end if;
 select jsonb_agg(jsonb_set(p,'{blocks}',coalesce((
   select jsonb_agg(b order by n) from jsonb_array_elements(p->'blocks') with ordinality x(b,n) where yca.visible(b)
 ),'[]'::jsonb)) order by seq) into result
 from jsonb_array_elements(d->'pages') with ordinality pg(p,seq) where yca.visible(p);
 return jsonb_build_object('theme',d->'theme','pages',coalesce(result,'[]'::jsonb));
end; $$;
create or replace function public.yca_edit(action text, doc jsonb default null, expected bigint default 0) returns jsonb language plpgsql security definer set search_path='' as $$
declare latest bigint; item jsonb;
begin
 if public.yca_role() not in ('admin','designer') then raise exception 'Staff only'; end if;
 perform pg_advisory_xact_lock(825317);
 select coalesce(max(id),0) into latest from yca.editions;
 if action in ('save','publish') then
  if latest is distinct from expected then raise exception 'Another editor saved first. Reload before editing.'; end if;
  if doc is null or jsonb_typeof(doc->'theme') is distinct from 'object' or octet_length(doc::text)>4000000 then raise exception 'Invalid page or over 4 MB'; end if;
  if jsonb_typeof(doc->'pages') is distinct from 'array' then raise exception 'Use the V3 editor'; end if;
  if (select count(*) from jsonb_array_elements(doc->'pages') x where x->>'slug'='home' and x->>'audience'='public' and coalesce(x->>'start','')='' and coalesce(x->>'end','')='')<>1 then raise exception 'Keep a public home page'; end if;
  if exists (select 1 from jsonb_array_elements(doc->'pages') x group by x->>'slug' having count(*)>1) then raise exception 'Duplicate page address'; end if;
  if exists (select 1 from jsonb_array_elements(doc->'pages') x where coalesce(x->>'slug','') !~ '^[a-z0-9-]{1,60}$' or jsonb_typeof(x->'blocks') is distinct from 'array') then raise exception 'Invalid page'; end if;
  for item in select value from jsonb_array_elements(doc->'pages') union all select b from jsonb_array_elements(doc->'pages') x cross join lateral jsonb_array_elements(x->'blocks') b loop
    if nullif(item->>'start','')::timestamptz >= nullif(item->>'end','')::timestamptz then raise exception 'Check scheduled dates'; end if;
  end loop;
  insert into yca.editions(editor,live,content) values(auth.uid(),action='publish',doc) returning id into latest;
 elsif action='restore' then
  return (select content from yca.editions where id=expected);
 elsif action<>'load' then raise exception 'Invalid action'; end if;
 return jsonb_build_object('version',latest,'doc',(select content from yca.editions where id=latest),'history',(select jsonb_agg(to_jsonb(h) order by id desc) from (select id,created,live from yca.editions order by id desc limit 25) h));
end; $$;
create function public.yca_coach(expected bigint default null, doc jsonb default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare v bigint;
begin
 if public.yca_role()<>'admin' then raise exception 'Administrator only'; end if;
 if doc is null then return coalesce((select jsonb_build_object('version',version,'data',data) from yca.workspace where id=1),'{"version":0}'::jsonb); end if;
 if octet_length(doc::text)>4000000 or jsonb_typeof(doc->'students') is distinct from 'array' then raise exception 'Invalid or oversized record'; end if;
 perform pg_advisory_xact_lock(825318);
 select coalesce(max(version),0) into v from yca.workspace;
 if expected is distinct from v then raise exception 'Another window saved first. Reload.'; end if;
 insert into yca.workspace values(1,v+1,doc) on conflict(id) do update set version=excluded.version,data=excluded.data;
 return jsonb_build_object('version',v+1);
end; $$;
create function public.yca_send(address text, title text, message text) returns boolean language plpgsql security definer set search_path='' as $$
declare dest uuid;
begin
 if public.yca_role()<>'admin' then raise exception 'Administrator only'; end if;
 select id into dest from auth.users where lower(email)=lower(trim(address)) and email_confirmed_at is not null and deleted_at is null;
 if dest is null then raise exception 'No confirmed member with this email'; end if;
 if length(trim(title)) not between 1 and 160 or length(trim(message)) not between 1 and 5000 then raise exception 'Check message length'; end if;
 insert into yca.mail(recipient,sender,subject,body) values(dest,auth.uid(),title,message);
 return true;
end; $$;
create function public.yca_inbox(mark bigint default null) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Login required'; end if;
 if mark is not null then update yca.mail set opened=now() where id=mark and recipient=auth.uid(); end if;
 return coalesce((select jsonb_agg(to_jsonb(t) order by t.id desc) from (select id,sent,subject,body,opened from yca.mail where recipient=auth.uid() order by id desc limit 100)t),'[]'::jsonb);
end; $$;
revoke all on function public.yca_role(),public.yca_site(),public.yca_edit(text,jsonb,bigint),public.yca_coach(bigint,jsonb),public.yca_send(text,text,text),public.yca_inbox(bigint) from public,anon,authenticated;
grant execute on function public.yca_site() to anon,authenticated;
grant execute on function public.yca_role(),public.yca_edit(text,jsonb,bigint),public.yca_coach(bigint,jsonb),public.yca_send(text,text,text),public.yca_inbox(bigint) to authenticated;
notify pgrst,'reload schema';

-- Only for an Academy V4 database. Stop editing in old windows first.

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
 update yca.v5_settings set revision=revno,body=doc-array['students','lessons','payments','events','awards','messages','expenses','adjustments','plans','records']::text[] where id=1;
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
 or (item->>'audience'='active' and (public.yca_role()='admin' or exists(select 1 from yca.v5_children() c where yca.v5_active(c)))))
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
 )),'[]'::jsonb) from yca.v5_children() k
$$;
revoke all on function yca.v5_active(jsonb),yca.v5_children(),public.yca_manage(bigint,jsonb,text),public.yca_family() from public,anon,authenticated;
grant execute on function public.yca_manage(bigint,jsonb,text),public.yca_family() to authenticated;
notify pgrst,'reload schema';

-- For version 5 only. Keep this transaction intact.

select pg_advisory_xact_lock(825318);
select 'yca.v5_settings'::regclass, 'yca.v5_links'::regclass;
create table yca.v6_policy(id boolean primary key default true check(id), require_mfa boolean not null default false, locked boolean not null default false);
insert into yca.v6_policy default values;
create table yca.v6_views(day date,slug text,signed boolean,views bigint default 1,primary key(day,slug,signed));
create table yca.v6_requests(id bigint generated always as identity primary key, who uuid references auth.users on delete cascade, stamp timestamptz default now(), kind text, details text, state text default 'New');
create table yca.v6_changes(id bigint generated always as identity primary key, actor uuid, stamp timestamptz default now(), item text, ref text, previous jsonb, updated jsonb);
alter table yca.v6_policy enable row level security;
alter table yca.v6_views enable row level security;
alter table yca.v6_requests enable row level security;
alter table yca.v6_changes enable row level security;
revoke all on yca.v6_policy,yca.v6_views,yca.v6_requests,yca.v6_changes from public,anon,authenticated;
create or replace function public.yca_role() returns text language sql stable security definer set search_path='' as $$
select case when auth.uid() is null then 'guest'
 when exists(select from yca.staff where uid=auth.uid()) then
 case when (select require_mfa from yca.v6_policy) and coalesce(auth.jwt()->>'aal','')<>'aal2' then 'verify'
 else (select kind from yca.staff where uid=auth.uid()) end
 when (select locked from yca.v6_policy) then 'blocked' else 'member' end
$$;
create function yca.v6_track() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into yca.v6_changes(actor,item,ref,previous,updated) values(auth.uid(),tg_table_name,coalesce(new.id,old.id),old.body,new.body);
 return null;
end $$;
revoke all on function yca.v6_track() from public,anon,authenticated;
create trigger record_change after insert or update or delete on yca.v5_payments for each row execute function yca.v6_track();
create trigger record_change after insert or update or delete on yca.v5_adjustments for each row execute function yca.v6_track();
create trigger record_change after insert or update or delete on yca.v5_records for each row execute function yca.v6_track();
create trigger record_change after insert or update or delete on yca.v5_expenses for each row execute function yca.v6_track();
alter function public.yca_manage(bigint,jsonb,text) rename to yca_manage_v5_internal;
revoke all on function public.yca_manage_v5_internal(bigint,jsonb,text) from public,anon,authenticated;
create function public.yca_manage(expected bigint default null,doc jsonb default null,action text default 'Save') returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb; student record; credit bigint; paid bigint; cost bigint; used bigint;
begin
 if public.yca_role() is distinct from 'admin' then raise exception 'Administrator only';end if;
 perform revision from yca.v5_settings where id=1 for update;
 if doc is null then return public.yca_manage_v5_internal()||jsonb_build_object('schema',6);end if;
 if exists(select from yca.v5_payments p left join jsonb_array_elements(doc->'payments') x on x->>'id'=p.id
 where x is null or (x-'voided') is distinct from (p.body-'voided') or (p.body?'voided' and x is distinct from p.body)
 or (x?'voided' and coalesce(length(trim(x->>'voided')),0)<1)) then raise exception 'Keep original receipts. Use Void with a reason.';end if;
 if exists(select from yca.v5_lessons l where l.body->>'locked'='Yes' and
 (not exists(select from jsonb_array_elements(doc->'lessons') x where x=l.body or (coalesce(action,'') like 'Unlock · _%' and x=jsonb_set(l.body,'{locked}','"No"')))
 or exists(select from (select id from yca.v5_students union select x->>'id' from jsonb_array_elements(doc->'students') x) s
 where (doc->'records'->(s.id||l.id)) is distinct from (select body from yca.v5_records r where r.id=s.id||l.id))))
 then raise exception 'Unlock this lesson before editing';end if;
 if exists(select from yca.v5_adjustments a where not exists(select from jsonb_array_elements(doc->'adjustments') x where x=a.body)) then raise exception 'Keep original credit adjustments. Post a correction.';end if;
 if exists(select from jsonb_array_elements(doc->'adjustments') x where coalesce(x->>'delta','') !~ '^-?[0-9]{1,3}$' or abs((x->>'delta')::int)>500 or coalesce(length(trim(x->>'why')),0)=0) then raise exception 'Check credit adjustment and reason';end if;
 result:=public.yca_manage_v5_internal(expected,doc,action);
 if exists(select from yca.v5_payments p where not exists(select from yca.v5_students s where s.id=p.body->>'sid') or
 coalesce(p.body->>'count','') !~ '^[0-9]{1,4}$' or coalesce(p.body->>'fee','') !~ '^[0-9]{1,9}$' or coalesce(p.body->>'total',p.body->>'fee','') !~ '^[0-9]{1,9}$') then raise exception 'Invalid receipt';end if;
 for student in select id,body from yca.v5_students loop
 select coalesce(sum((body->>'count')::int),0),coalesce(sum((body->>'fee')::int),0),coalesce(sum(coalesce(body->>'total',body->>'fee')::int),0)
 into credit,paid,cost from yca.v5_payments where body->>'sid'=student.id and nullif(body->>'voided','') is null;
 credit:=credit+(select coalesce(sum((body->>'delta')::int),0) from yca.v5_adjustments where body->>'sid'=student.id);
 select count(*) into used from yca.v5_records r join yca.v5_lessons l on r.id=student.id||l.id
 where case when r.body?'status' then r.body->>'status' in ('Present','Absent · charged') else (r.body->>'present')::boolean end;
 if student.body->'summary' is distinct from jsonb_build_object('left',credit-used,'due',cost-paid,'paid',paid,'used',used) then raise exception 'Balance mismatch. Refresh the register and review credits.';end if;
 end loop;
 return result;
end $$;
create function public.yca_guardian(student_id text,title text,message text) returns boolean language plpgsql security definer set search_path='' as $$
declare recipient_id uuid;
begin
 if public.yca_role() is distinct from 'admin' then raise exception 'Administrator only';end if;
 select u.id into strict recipient_id from yca.v5_links l join yca.v5_students s on s.id=l.sid join auth.users u on u.id=l.guardian and lower(u.email)=l.address
 where l.sid=student_id and u.deleted_at is null and u.email_confirmed_at is not null and coalesce(s.body->>'mode','')<>'Suspended';
 if coalesce(length(trim(title)),0) not between 1 and 160 or coalesce(length(trim(message)),0) not between 1 and 5000 then raise exception 'Check message';end if;
 insert into yca.mail(recipient,sender,subject,body) values(recipient_id,auth.uid(),title,message);return true;
end $$;
create function public.yca_view6(slug6 text) returns void language sql security definer set search_path='' as $$
 insert into yca.v6_views as a(day,slug,signed) select (now() at time zone 'Asia/Taipei')::date,slug6,auth.uid() is not null
 where slug6 ~ '^[a-z0-9-]{1,60}$' and exists(select from jsonb_array_elements(coalesce(public.yca_site()->'pages','[]')) x where x->>'slug'=slug6 and x->>'audience'='public')
 on conflict(day,slug,signed) do update set views=a.views+1
$$;
create function public.yca_apply6(category text,description text) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if public.yca_role() is distinct from 'member' or not exists(select from auth.users where id=auth.uid() and email_confirmed_at is not null and deleted_at is null) then raise exception 'Confirmed family account required'; end if;
 perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
 if (select count(*) from yca.v6_requests where who=auth.uid() and stamp>now()-interval '1 day')>=8 then raise exception 'Daily request limit reached';end if;
 if coalesce(category,'') not in ('Trial','Registration','Order','Event','Contact','Correction','Close account') or coalesce(length(trim(description)),0) not between 2 and 800 then raise exception 'Check your request';end if;
 insert into yca.v6_requests(who,kind,details) values(auth.uid(),category,description);return true;
end $$;
create function public.yca_desk6(ticket bigint default null,stage text default null) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if public.yca_role() is distinct from 'admin' then raise exception 'Administrator only';end if;
 if ticket is not null and stage in ('New','Waiting','Approved','Declined','Closed') then update yca.v6_requests set state=stage where id=ticket;end if;
 return jsonb_build_object('version',6,'policy',(select to_jsonb(p) from yca.v6_policy p),'aal',auth.jwt()->>'aal',
 'requests',(select jsonb_agg(to_jsonb(x)) from (select r.*,u.email from yca.v6_requests r join auth.users u on u.id=r.who order by r.id desc limit 200)x),
 'views',(select jsonb_agg(to_jsonb(x)) from (select * from yca.v6_views where day>current_date-365 order by day desc)x),
 'sent',(select jsonb_agg(to_jsonb(x)) from (select m.subject,m.sent,m.opened,u.email from yca.mail m join auth.users u on u.id=m.recipient order by m.id desc limit 100)x),
 'history',(select jsonb_agg(to_jsonb(x)) from (select stamp,item,ref,previous,updated,actor from yca.v6_changes order by id desc limit 60)x));
end $$;
revoke all on function public.yca_manage(bigint,jsonb,text),public.yca_guardian(text,text,text),public.yca_view6(text),public.yca_apply6(text,text),public.yca_desk6(bigint,text) from public,anon,authenticated;
grant execute on function public.yca_manage(bigint,jsonb,text),public.yca_guardian(text,text,text),public.yca_apply6(text,text),public.yca_desk6(bigint,text) to authenticated;
grant execute on function public.yca_view6(text) to anon,authenticated;
create or replace function yca.v5_children() returns setof jsonb language sql stable security definer set search_path='' as $$
 select s.body from yca.v5_students s join yca.v5_links l on l.sid=s.id
 join auth.users u on u.id=l.guardian and lower(u.email)=l.address
 where public.yca_role() not in ('blocked','verify') and u.id=auth.uid() and u.deleted_at is null and u.email_confirmed_at is not null
 and coalesce(s.body->>'mode','Automatic')<>'Suspended'
$$;
create or replace function yca.visible(item jsonb) returns boolean language sql stable set search_path='' as $$
 select coalesce((item->>'audience'='public' or (item->>'audience'='members' and public.yca_role() in ('member','admin','designer'))
 or (item->>'audience'='active' and (public.yca_role()='admin' or exists(select 1 from yca.v5_children() c where yca.v5_active(c)))))
 and coalesce(nullif(item->>'start','')::timestamptz,'-infinity')<=now()
 and coalesce(nullif(item->>'end','')::timestamptz,'infinity')>now(),false)
$$;
create or replace function public.yca_family() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object(
 'name',k->>'name','level',k->>'group','active',yca.v5_active(k),'until',k->>'until',
 'left',k#>'{summary,left}','due',k#>'{summary,due}',
 'lessons',(select jsonb_agg(jsonb_build_object('title',l.body->>'title','date',l.body->>'date','feedback',r.body->>'note',
 'status',coalesce(r.body->>'status',case when r.body is null then null when (r.body->>'present')::boolean then 'Present' else 'Absent' end),
 'scores',r.body->'scores','skills',l.body->'skills','task',case when yca.v5_active(k) then l.body->>'task' end) order by l.body->>'date' desc)
 from yca.v5_lessons l left join yca.v5_records r on r.id=(k->>'id')||l.id
 where l.body->>'release'='Shared' and coalesce(nullif(l.body->>'releaseDate','')::date,'-infinity'::date)<=(now() at time zone 'Asia/Taipei')::date and (r.id is not null or (yca.v5_active(k) and l.body->>'group'=k->>'group'))),
 'payments',(select jsonb_agg(jsonb_build_object('date',p.body->>'date','amount',p.body->'fee','count',p.body->'count','id',p.id) order by p.pos) from yca.v5_payments p where p.body->>'sid'=k->>'id' and p.body->>'voided' is null),
 'awards',(select jsonb_agg(jsonb_build_object('chapter',a.body->>'chapter','date',a.body->>'date','coach',a.body->>'coach','school',a.body->>'school','id',a.id)) from yca.v5_awards a where a.body->>'sid'=k->>'id')
 )),'[]'::jsonb) from yca.v5_children() k
$$;
create or replace function public.yca_inbox(mark bigint default null) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if public.yca_role() in ('blocked','verify') then raise exception 'Account unavailable';end if;
 if auth.uid() is null then raise exception 'Login required'; end if;
 if mark is not null then update yca.mail set opened=now() where id=mark and recipient=auth.uid(); end if;
 return coalesce((select jsonb_agg(to_jsonb(t) order by t.id desc) from (select id,sent,subject,body,opened from yca.mail where recipient=auth.uid() order by id desc limit 100)t),'[]'::jsonb);
end; $$;
notify pgrst,'reload schema';


commit;
