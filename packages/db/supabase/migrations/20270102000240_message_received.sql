-- message.received (docs/77-crm-automations-plan, Data): an outbox row for each new inbound
-- message, read by the automations (a reply ends a run; a message can start one).
-- messages_received_event can never fail or slow the storing of a message: its whole body sits
-- in a block that turns any error into a warning, it takes no lock and touches no other row, and
-- it returns at once for a reaction, edit or revoke marker, a row older than a day, a quiet
-- import, one of the academy's own numbers, or while no reader is on (crm_automations_on() or
-- crm_api_on()). The event id is domain_event_id('message.received:' || id): a valid uuid, and
-- the same message never makes two events.
-- create trigger takes a short SHARE ROW EXCLUSIVE lock on messages: lock_timeout 5 s.
-- Idempotent.
--
-- MANUAL ROLLBACK (first, before the functions of 220 and 230):
--   drop trigger if exists messages_received_event on public.messages;
--   drop function if exists public.crm_message_received_event();

set local lock_timeout = '5s';

create or replace function public.crm_message_received_event() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  begin
    if public.message_is_reaction(new.interactive_payload)
      or new.created_at < now() - interval '1 day'
      or new.conversation_id is null
      or public.quiet_import()
      or not (public.crm_automations_on() or public.crm_api_on())
      or exists (select 1 from public.wa_numbers w where w.display_phone_e164 = new.phone_e164)
    then
      return null;
    end if;
    perform public.enqueue_domain_event('message.received',
      jsonb_build_object('message_id', new.id, 'conversation_id', new.conversation_id),
      public.domain_event_id('message.received:' || new.id));
  exception when others then
    raise warning 'crm_message_received_event: message % made no event: % (%)',
      new.id, sqlerrm, sqlstate;
  end;
  return null;
end $$;

drop trigger if exists messages_received_event on public.messages;
create trigger messages_received_event after insert on public.messages
  for each row when (new.direction = 'inbound')
  execute function public.crm_message_received_event();

revoke all on function public.crm_message_received_event() from public, anon, authenticated;
