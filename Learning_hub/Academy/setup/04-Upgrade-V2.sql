-- Only use this on an existing V2 academy database. Back up first.
begin;
select 'yca.editions'::regclass;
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
revoke all on function public.yca_site(),public.yca_edit(text,jsonb,bigint) from public,anon,authenticated;
grant execute on function public.yca_site() to anon,authenticated;
grant execute on function public.yca_edit(text,jsonb,bigint) to authenticated;
notify pgrst,'reload schema';
commit;
