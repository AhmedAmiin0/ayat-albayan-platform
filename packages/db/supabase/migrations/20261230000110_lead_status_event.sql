-- lead.status_changed {lead_id, from, to} (docs/77-crm-pipeline-plan «Races and events»): from one
-- trigger on leads, since bookings, subscriptions, the inbox and the board all write that column.
--   1. crm_pipeline_send(kind, payload): the broadcast crm_inbox_tell sends (event
--      crm_inbox_changed, topic inbox:staff, ids only), without its outbox row. No Realtime
--      schema (CI): no send.
--   2. crm_pipeline_lead_event(): on insert (from null) and on an update that changes status,
--      only while crm_pipeline_on(), read before any subtransaction so a write costs nothing more
--      while off. Two guarded blocks, each turning any error into a warning, so it never stops an inbound message, a booking or a subscription: the outbox row first
--      (none sent when it fails), then the broadcast (a failure keeps the outbox row). It takes
--      no lock and writes no contact, chat or message: a booking locks the phone before the lead.
-- Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   drop trigger if exists leads_pipeline_event on public.leads;
--   drop function if exists public.crm_pipeline_lead_event(), public.crm_pipeline_send(text, jsonb);

set local lock_timeout = '5s';

create or replace function public.crm_pipeline_send(p_kind text, p_payload jsonb) returns void
  language plpgsql volatile security definer set search_path = '' as $$
begin
  if to_regprocedure('realtime.send(jsonb,text,text,boolean)') is not null then
    perform realtime.send(jsonb_build_object('kind', p_kind, 'payload', p_payload),
      'crm_inbox_changed', 'inbox:staff', true);
  end if;
end $$;

create or replace function public.crm_pipeline_lead_event() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  v_payload jsonb;
begin
  if tg_op = 'UPDATE' and new.status is not distinct from old.status then
    return null;
  end if;
  if not public.crm_pipeline_on() then
    return null;
  end if;
  begin
    v_payload := jsonb_build_object('lead_id', new.id,
      'from', case when tg_op = 'UPDATE' then old.status end, 'to', new.status);
    perform public.enqueue_domain_event('lead.status_changed', v_payload, gen_random_uuid());
  exception when others then
    raise warning 'crm_pipeline_lead_event outbox %: % (%)', new.id, sqlerrm, sqlstate;
    return null;
  end;
  begin
    perform public.crm_pipeline_send('lead.status_changed', v_payload);
  exception when others then
    raise warning 'crm_pipeline_lead_event send %: % (%)', new.id, sqlerrm, sqlstate;
  end;
  return null;
end $$;

revoke all on function public.crm_pipeline_send(text, jsonb) from public, anon, authenticated;
revoke all on function public.crm_pipeline_lead_event() from public, anon, authenticated;
grant execute on function public.crm_pipeline_send(text, jsonb) to service_role;

drop trigger if exists leads_pipeline_event on public.leads;
create trigger leads_pipeline_event after insert or update of status on public.leads
  for each row execute function public.crm_pipeline_lead_event();
