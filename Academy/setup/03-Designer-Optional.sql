-- Confirm the designer email first. Replace only the address between quotes.
do $$
declare owner_email text := 'YOUR-EMAIL-HERE';
declare_id uuid;
begin
 select id into declare_id from auth.users where lower(email)=lower(trim(owner_email)) and email_confirmed_at is not null and deleted_at is null;
 if declare_id is null then raise exception 'Create account on the site and confirm email first. Check your spelling.';end if;
 insert into yca.staff values(declare_id,'designer') on conflict(uid) do update set kind='designer';
end; $$;
