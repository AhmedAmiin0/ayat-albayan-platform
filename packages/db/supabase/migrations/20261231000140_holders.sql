-- module: hr
-- profiles_holding(p_key): the ids of every login that holds one key, in one read, for a notice
-- that goes to whoever may act on it (docs/81-hr.md §6). A login has the role it was given, or the
-- system role of its base role. The system admin holds every key, whatever its rows list, as in
-- the API. A disabled login holds nothing.
-- One array, so the row limit of the REST layer never cuts it. Expand only, idempotent.
--
-- MANUAL ROLLBACK (after the code rollback): drop function profiles_holding(text).

set local lock_timeout = '5s';

create or replace function public.profiles_holding(p_key text) returns uuid[]
  language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(p.id order by p.id), '{}')
  from public.profiles p
  join public.roles r
    on (p.role_id is not null and r.id = p.role_id)
    or (p.role_id is null and r.is_system and r.base_role = p.role)
  where p.disabled_at is null
    and ((r.is_system and r.key = 'admin')
      or exists (select 1 from public.role_permissions rp
        where rp.role_id = r.id and rp.permission = p_key))
$$;

revoke execute on function public.profiles_holding(text) from public, anon, authenticated;
grant execute on function public.profiles_holding(text) to service_role;
