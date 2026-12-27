-- Studio 7. Rehearse on a test copy of V6. Keeps existing Studio data and key.
begin;
select 'yca.v6_policy'::regclass,'yca.v5_links'::regclass;
select 'yca.v5_students'::regclass,'public.yca_role()'::regprocedure,'yca.v5_active(jsonb)'::regprocedure;
create table if not exists yca.studio_store (
 id boolean primary key default true check(id),
 bridge text not null default replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),
 revision bigint not null default 0,
 body jsonb not null default '{}'::jsonb
);
alter table yca.studio_store enable row level security;
revoke all on yca.studio_store from public, anon, authenticated;
insert into yca.studio_store default values on conflict(id) do nothing;
create or replace function public.yca_studio_bridge(secret_key text,expected bigint default null, replacement jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); role_name text; snapshot jsonb; rev bigint; roster jsonb; profiles jsonb;
begin
 if me is null or not exists(select 1 from yca.studio_store s where s.id and s.bridge=secret_key) then raise exception 'Studio unavailable';end if;
 role_name:=public.yca_role();
 if role_name not in ('admin','member') or role_name is null then raise exception 'Member sign-in required';end if;
 select body,revision into strict snapshot,rev from yca.studio_store where id;
 select coalesce(jsonb_object_agg(x.uid::text,x.label),'{}'::jsonb) into roster from (
 select u.id as uid,string_agg(s.body->>'name',', ' order by s.id) as label
 from yca.v5_links l join yca.v5_students s on s.id=l.sid
 join auth.users u on u.id=l.guardian and lower(u.email)=l.address
 where u.deleted_at is null and u.email_confirmed_at is not null and yca.v5_active(s.body)
 and not exists(select from yca.v6_policy where locked) group by u.id
 union all select f.uid,'Coach' from yca.staff f where f.kind='admin'
 ) x;
 if role_name<>'admin' and not (roster ? me::text) then raise exception 'Active membership required';end if;
 if replacement is not null then
   if jsonb_typeof(replacement)<>'object' or octet_length(replacement::text)>1800000 then raise exception 'Studio data limit';end if;
   update yca.studio_store set body=replacement,revision=revision+1 where id and revision=expected and bridge=secret_key;
   return jsonb_build_object('saved',found);
 end if;
 select coalesce(jsonb_object_agg(t.uid,t.students),'{}'::jsonb) into profiles from (
  select l.guardian::text uid,jsonb_object_agg(s.id,coalesce(s.body->>'name','Student')) students
  from yca.v5_links l join yca.v5_students s on s.id=l.sid
  join auth.users u on u.id=l.guardian and lower(u.email)=l.address
  where u.deleted_at is null and u.email_confirmed_at is not null and yca.v5_active(s.body)
  and (role_name='admin' or u.id=me) and not exists(select from yca.v6_policy where locked)
  group by l.guardian
 ) t;
 if role_name<>'admin' then
  select jsonb_object_agg(k,'Member'::text) into roster from jsonb_object_keys(roster) as keys(k);
 end if;
 return jsonb_build_object('version',7,'profiles',profiles,'me',me,'admin',role_name='admin','roster',roster,'rev',rev,'state',snapshot);
end $$;
revoke all on function public.yca_studio_bridge(text,bigint,jsonb) from public,anon,authenticated;
grant execute on function public.yca_studio_bridge(text,bigint,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
