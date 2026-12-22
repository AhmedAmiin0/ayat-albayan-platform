-- A chat row made without a message (migration 20261229000130: the backfill, a manual contact,
-- an import) starts 'closed' with closed_at null. On develop a new chat row starts 'open',
-- whoever writes first, so crm_inbox_status_follow (migration 20261227000110) gains one rule,
-- the same in the pure state machine (@ab/shared conversation-status.ts, event
-- 'first_message'):
--   any message on a chat that is 'closed' with closed_at null (nobody closed it) → 'open',
--     before the one-day and reaction checks, so an automated or backdated first message opens
--     it as it would a brand-new chat. A fresh inbound message skips this rule and ends
--     'pending' through the inbound rule, in one update.
-- Every other rule is word for word phase 2's: inbound → 'pending'; a staff reply moves only
-- 'pending' (a chat a person closed has closed_at and stays closed); automated and backdated
-- sends and reaction markers move nothing else; a failure never aborts the message insert.
-- Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   create or replace function public.crm_inbox_status_follow() … with migration
--     20261227000110_inbox_status.sql's body, verbatim.

set local lock_timeout = '5s';

create or replace function public.crm_inbox_status_follow() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if new.conversation_id is null then
    return null;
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

revoke all on function public.crm_inbox_status_follow() from public, anon, authenticated;
