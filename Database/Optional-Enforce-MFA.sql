-- Only after EVERY staff member has successfully verified an authenticator.
begin;
do $$ begin
 if not exists(select from yca.staff where kind='admin') or exists(select from yca.staff s where not exists(select from auth.mfa_factors f where f.user_id=s.uid and f.factor_type='totp' and f.status='verified')) then
 raise exception 'Stop. Enrol EVERY staff account first.'; end if;
 update yca.v6_policy set require_mfa=true;
end $$;
commit;
