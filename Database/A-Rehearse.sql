-- For version 5 only. Keep this transaction intact.
begin;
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
select case when to_regclass('yca.v6_policy') is not null
and not has_function_privilege('authenticated','public.yca_manage_v5_internal(bigint,jsonb,text)','execute')
and not has_function_privilege('anon','public.yca_desk6(bigint,text)','execute')
and not has_function_privilege('anon','public.yca_family()','execute')
and has_function_privilege('authenticated','public.yca_guardian(text,text,text)','execute')
and (select count(*) from pg_trigger where tgname='record_change' and tgrelid in ('yca.v5_payments'::regclass,'yca.v5_records'::regclass,'yca.v5_adjustments'::regclass,'yca.v5_expenses'::regclass))=4
then 'PASS · V6 structure' else 'STOP' end as result;
rollback;
