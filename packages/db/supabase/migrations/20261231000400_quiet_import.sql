-- Copying old messages in (the CRM import) must not ring, move or announce anything: an old
-- message is history, not news. quiet_import() is true only while the transaction-local setting
-- app.quiet_import is 'on' (set_config('app.quiet_import', 'on', true) inside the import's
-- transaction). With the setting absent every function below gives exactly today's result.
-- Asked by:
--   * crm_contacts_tell: no domain event and no contact broadcast;
--   * inbox_broadcast_changed / inbox_broadcast_updated: no live inbox send;
--   * crm_inbox_status_follow: no conversation status change;
--   * messages_touch_updated_at: an update keeps the row's stamp;
--   * messages_quiet_stamp (new, before insert, only when quiet): the stamp is the row's own
--     created_at, so the phones' sync cursor (GET /threads/sync) never pages old rows in;
--   * messages_record_tombstones: no tombstone.
-- Who can use it: only the service role writes messages (RLS on messages, no insert or update
-- grant to anon or authenticated); a signed-in user who sets the setting can write no message.
-- Function bodies and one new trigger only; no row is read or changed.
-- SQL test: e2e/tests/messaging/quiet-import.sql.spec.ts.
-- Idempotent.
--
-- MANUAL ROLLBACK (old bodies first, verbatim):
--   crm_contacts_tell from 20261229000120_contact_ensure.sql;
--   inbox_broadcast_changed and inbox_broadcast_updated from 20261107000500_inbox_live_rows.sql;
--   crm_inbox_status_follow from 20261229000140_contact_status_follow.sql;
--   messages_touch_updated_at and messages_record_tombstones from
--     20261106001200_messages_sync_cursor.sql;
--   then: drop trigger if exists messages_quiet_stamp on public.messages;
--   drop function if exists public.messages_quiet_stamp(), public.quiet_import();

set local lock_timeout = '5s';

create or replace function public.quiet_import() returns boolean
  language sql stable security definer set search_path = '' as $$
  select coalesce(pg_catalog.current_setting('app.quiet_import', true) = 'on', false)
$$;
revoke all on function public.quiet_import() from public, anon, authenticated;

create or replace function public.crm_contacts_tell(p_kind text, p_payload jsonb, p_id uuid)
returns void
  language plpgsql volatile security definer set search_path = '' as $$
begin
  if public.quiet_import() then
    return;
  end if;
  if p_kind = 'contact.updated'
    and current_setting('crm_contacts.quiet_updates', true) = 'on' then
    return;
  end if;
  perform public.enqueue_domain_event(p_kind, p_payload, coalesce(p_id, gen_random_uuid()));
  if to_regprocedure('realtime.send(jsonb,text,text,boolean)') is not null then
    perform realtime.send(jsonb_build_object('kind', p_kind, 'payload', p_payload),
      'crm_contacts_changed', 'inbox:staff', true);
  end if;
end $$;

create or replace function public.inbox_broadcast_changed() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  v_events jsonb[];
begin
  if public.quiet_import() then
    return null;
  end if;
  begin
    select public.inbox_live_events(jsonb_agg(jsonb_build_object(
        'phone', c.phone_e164::text, 'row', public.inbox_live_row(to_jsonb(c)))))
      into v_events from changed c where c.phone_e164 is not null;
    if v_events is not null then
      perform public.inbox_live_send_events(v_events);
    end if;
  exception when others then
    raise warning 'inbox_broadcast_changed: % (%)', sqlerrm, sqlstate;
  end;
  return null;
end $$;

create or replace function public.inbox_broadcast_updated() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  v_events jsonb[];
begin
  if public.quiet_import() then
    return null;
  end if;
  begin
    select public.inbox_live_events(jsonb_agg(jsonb_build_object('phone', c.phone_e164::text,
        'row', case when public.inbox_tick_only(to_jsonb(o), to_jsonb(c))
                    then public.inbox_live_row(to_jsonb(c)) end)))
      into v_events
      from changed c join old_rows o on o.id = c.id
     where c.phone_e164 is not null
       and not public.only_path_moved(to_jsonb(o), to_jsonb(c), 'media_path');
    if v_events is not null then
      perform public.inbox_live_send_events(v_events);
    end if;
  exception when others then
    raise warning 'inbox_broadcast_updated: % (%)', sqlerrm, sqlstate;
  end;
  return null;
end $$;

create or replace function public.crm_inbox_status_follow() … with migration
--     20261227000110_inbox_status.sql's body, verbatim.

set local lock_timeout = '5s';

create or replace function public.crm_inbox_status_follow() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if public.quiet_import() then
    return null;
  end if;
  if new.conversation_id is null then
    return null;
  end if;
  if ((new.direction = 'inbound' or new.created_by is not null)
      and not public.message_is_reaction(new.interactive_payload)) or exists (
    select 1 from public.conversations c
    where c.id = new.conversation_id and c.status = 'closed' and c.closed_at is null
  ) then
    perform pg_advisory_xact_lock(850, hashtext(new.phone_e164::text));
  end if;
  update public.conversations c
    set status = 'open'
    where c.id = new.conversation_id and c.status = 'closed' and c.closed_at is null
      and not (new.direction = 'inbound' and new.created_at >= now() - interval '1 day'
        and not public.message_is_reaction(new.interactive_payload));
  if new.conversation_id is null or new.created_at < now() - interval '1 day'
    or public.message_is_reaction(new.interactive_payload) then
    return null;
  end if;
  if new.direction = 'inbound' then
    update public.conversations c
      set status = 'pending', snoozed_until = null, closed_at = null
      where c.id = new.conversation_id
        and (c.status <> 'pending' or c.snoozed_until is not null or c.closed_at is not null);
    return null;
  end if;
  update public.conversations c
    set status = 'open'
    where c.id = new.conversation_id and c.status = 'pending' and new.created_by is not null;
  return null;
exception when others then
  raise warning 'crm_inbox_status_follow: message % left the status as it was: % (%)',
    new.id, sqlerrm, sqlstate;
  return null;
end $$;

create or replace function public.messages_touch_updated_at() returns trigger
  language plpgsql set search_path = '' as $$
begin
  if public.quiet_import() then
    new.updated_at := old.updated_at;
    return new;
  end if;
  new.updated_at := greatest(pg_catalog.clock_timestamp(), old.updated_at + interval '1 microsecond');
  return new;
end $$;

create or replace function public.messages_record_tombstones() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if public.quiet_import() then
    return null;
  end if;
  insert into public.message_tombstones (id, phone_e164)
  select o.id, o.phone_e164 from old_rows o
  on conflict (id) do update
    set phone_e164 = excluded.phone_e164, deleted_at = pg_catalog.clock_timestamp();
  return null;
end $$;

revoke all on function public.crm_contacts_tell(text, jsonb, uuid) from public, anon, authenticated;
revoke all on function public.inbox_broadcast_changed() from public, anon, authenticated;
revoke all on function public.inbox_broadcast_updated() from public, anon, authenticated;
revoke all on function public.crm_inbox_status_follow() from public, anon, authenticated;
revoke all on function public.messages_touch_updated_at() from public, anon, authenticated;
revoke all on function public.messages_record_tombstones() from public, anon, authenticated;

create or replace function public.messages_quiet_stamp() returns trigger
  language plpgsql set search_path = '' as $$
begin
  new.updated_at := new.created_at;
  return new;
end $$;
revoke all on function public.messages_quiet_stamp() from public, anon, authenticated;

drop trigger if exists messages_quiet_stamp on public.messages;
create trigger messages_quiet_stamp before insert on public.messages
  for each row when (public.quiet_import())
  execute function public.messages_quiet_stamp();
