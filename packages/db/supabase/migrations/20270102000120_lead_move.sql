-- The board's one write (docs/77-crm-pipeline-plan «Races and events»).
-- crm_lead_move(lead, from, to, actor): the status moves only while it is still `from`, and the
-- audit row (as LeadsService.changeStatus writes it, plus via 'pipeline') goes in the same
-- transaction, so a failing audit insert leaves the status as it was. Null when the row moved
-- meanwhile or is gone. It refuses «converted» either way (only a subscription converts, and a
-- subscribed lead stays) and a move to the same stage; it waits at most 3 s for the row. A leaf:
-- one plain compare-and-set of status only (no row lock, which would block an inbound message's
-- foreign key check; no name or phone, which fire the contact triggers), and no
-- advisory lock, since a booking takes the phone's lock before the lead. Service role only.
-- Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   drop function if exists public.crm_lead_move(uuid, public.lead_status, public.lead_status,
--     uuid);

set local lock_timeout = '5s';

create or replace function public.crm_lead_move(
  p_lead uuid, p_from public.lead_status, p_to public.lead_status, p_actor uuid
) returns public.lead_status
  language plpgsql volatile security definer set search_path = '' set lock_timeout = '3s' as $$
begin
  if p_to = 'converted' or p_from = 'converted' then
    raise exception 'crm_lead_move: converted is fixed' using errcode = '22023';
  end if;
  if p_from is null or p_to is null or p_from = p_to then
    raise exception 'crm_lead_move: from and to must differ' using errcode = '22023';
  end if;
  update public.leads set status = p_to where id = p_lead and status = p_from;
  if not found then
    return null;
  end if;
  insert into public.audit_log (actor_id, entity, entity_id, action, before, after)
  values (p_actor, 'leads', p_lead, 'status_change', jsonb_build_object('status', p_from),
    jsonb_build_object('status', p_to, 'via', 'pipeline'));
  return p_to;
end $$;

revoke all on function public.crm_lead_move(uuid, public.lead_status, public.lead_status, uuid)
  from public, anon, authenticated;
grant execute on function public.crm_lead_move(uuid, public.lead_status, public.lead_status, uuid)
  to service_role;

-- The pipeline calls functions the gateway does not know yet, so it reads them again.
notify pgrst, 'reload schema';
