-- Everyone has a contact, the run (docs/77-crm-contacts-plan «Everyone has a contact»): batches
-- of crm_contacts_backfill (migration 20261229000130) in a transaction of their own, so the
-- record triggers are already live and no write to leads or guardian_phones waits on the
-- trigger's creation. Each number holds its per-phone advisory lock until commit, so one run
-- stops at 2,000 numbers; it ends with a warning that says how many lead and family numbers
-- still have no WhatsApp identity. Running it again (or crm_contacts_backfill from the service
-- role) carries on where it stopped; the parity check (migration 20261229000180) counts the gap.
-- Nothing is sent and no lead, student or family is made. Re-runnable.
--
-- MANUAL ROLLBACK (after the code rollback): nothing to drop. The message-less chat rows it made
--   are deleted as migration 20261229000130's note says:
--     delete from public.conversations c where c.status = 'closed' and c.closed_at is null
--       and not exists (select 1 from public.messages m where m.conversation_id = c.id)
--       and not exists (select 1 from public.conversation_notes n where n.conversation_id = c.id);

set local lock_timeout = '5s';

do $$
declare
  v_rows int;
  v_done int := 0;
  v_left int;
begin
  loop
    v_rows := public.crm_contacts_backfill(least(200, 2000 - v_done));
    v_done := v_done + v_rows;
    exit when v_rows = 0 or v_done >= 2000;
  end loop;
  select count(*) into v_left from (
    select l.phone_e164::text as phone from public.leads l
    union
    select gp.phone_e164::text from public.guardian_phones gp
  ) x
  where not exists (select 1 from public.contact_identities i
    where i.channel = 'whatsapp' and i.external_id = x.phone);
  raise warning 'crm contacts backfill: % numbers given a contact, % lead and family numbers left',
    v_done, v_left;
end $$;
