-- module: hr
-- A change of the staff file told to the server and to the open pages (docs/81-hr-plan.md).
--
-- 1. staff_tell(kind, payload): the outbox row (enqueue_domain_event), one for the same payload in
--    one transaction, and one broadcast a kind and transaction: a page re-reads by the kind alone,
--    so an import of two hundred people nudges it once. Ids only, never a name.
-- 2. staff_live_send: the broadcast on the private topic 'hr:staff'. Nothing is sent on a stack
--    without the Realtime service.
-- 3. staff_member_changed: tells staff_member.changed after every write of a person or a contract,
--    whoever wrote it: the API, or the triggers that follow a teacher and a login.
-- 4. staff_live_reader: who may join the topic, the holders of staff.read or staff.papers. A leader
--    and the person themselves hold no key and read their page again when they open it.
-- 5. staff_live_install: the select policy on realtime.messages; run it again once Realtime is up.
-- Expand only, idempotent.
--
-- MANUAL ROLLBACK (after the code rollback): drop the triggers staff_member_changed on
--   staff_members and staff_contracts, the policy hr_staff_read on realtime.messages, then the
--   functions staff_live_install(), staff_live_reader(), staff_member_changed(),
--   staff_tell(text, jsonb) and staff_live_send(text, jsonb).

set local lock_timeout = '5s';

create or replace function public.staff_live_send(p_kind text, p_payload jsonb) returns void
  language plpgsql volatile security definer set search_path = '' as $$
begin
  if to_regprocedure('realtime.send(jsonb,text,text,boolean)') is not null then
    perform realtime.send(jsonb_build_object('kind', p_kind, 'payload', p_payload),
      'staff_changed', 'hr:staff', true);
  end if;
end $$;

create or replace function public.staff_tell(p_kind text, p_payload jsonb) returns void
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_told text := 'staff_live.' || replace(p_kind, '.', '_');
begin
  perform public.enqueue_domain_event(p_kind, p_payload,
    md5(p_kind || p_payload::text || pg_current_xact_id()::text)::uuid);
  if current_setting(v_told, true) is distinct from 'on' then
    perform set_config(v_told, 'on', true);
    perform public.staff_live_send(p_kind, p_payload);
  end if;
end $$;

-- The argument names the column that holds the person.
create or replace function public.staff_member_changed() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  v_row jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
begin
  perform public.staff_tell('staff_member.changed',
    jsonb_build_object('member_id', v_row -> tg_argv[0]));
  return null;
end $$;

create or replace function public.staff_live_reader() returns boolean
  language sql stable security definer set search_path = '' as $$
  select coalesce((
    select (r.is_system and r.key = 'admin')
      or exists (select 1 from public.role_permissions rp
        where rp.role_id = r.id and rp.permission in ('staff.read', 'staff.papers'))
    from public.profiles p
    join public.roles r
      on (p.role_id is not null and r.id = p.role_id)
      or (p.role_id is null and r.is_system and r.base_role = p.role)
    where p.id = auth.uid() and p.disabled_at is null
  ), false)
$$;

create or replace function public.staff_live_install() returns boolean
  language plpgsql security definer set search_path = '' as $$
begin
  if to_regclass('realtime.messages') is null then
    raise notice 'staff_live_install: Realtime is not running here; run it again once it is';
    return false;
  end if;
  drop policy if exists hr_staff_read on realtime.messages;
  create policy hr_staff_read on realtime.messages for select to authenticated
    using (
      realtime.messages.extension = 'broadcast'
      and (select realtime.topic()) = 'hr:staff'
      and (select public.staff_live_reader())
    );
  return true;
end $$;

revoke execute on function public.staff_live_send(text, jsonb), public.staff_tell(text, jsonb),
  public.staff_member_changed(), public.staff_live_reader(), public.staff_live_install()
  from public, anon, authenticated;
grant execute on function public.staff_tell(text, jsonb) to service_role;
grant execute on function public.staff_live_reader() to authenticated;

drop trigger if exists staff_member_changed on public.staff_members;
create trigger staff_member_changed after insert or update or delete on public.staff_members
  for each row execute function public.staff_member_changed('id');
drop trigger if exists staff_member_changed on public.staff_contracts;
create trigger staff_member_changed after insert or update or delete on public.staff_contracts
  for each row execute function public.staff_member_changed('member_id');

select public.staff_live_install();
