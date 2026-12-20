-- Run once, only in a new Supabase Academy project.
begin;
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
commit;
