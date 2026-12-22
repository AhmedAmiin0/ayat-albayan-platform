-- A chat row made without a message (migration 20261229000130: the backfill, a manual contact,
-- an import) starts 'closed'. crm_inbox_status_follow (migration 20261227000110) moves only
-- 'pending' to 'open' on a staff reply, so a chat WE start with such a person would stay closed
-- with live messages. New row, the same in the pure state machine (@ab/shared
-- conversation-status.ts, event 'first_reply'):
--   the first staff message (outbound, created_by set) on a chat with no earlier message → 'open',
--     from any status, as a brand-new chat is today.
-- Every other rule is kept: inbound → 'pending'; a later staff reply moves only 'pending' (a chat a
-- person closed on purpose stays closed); automated and backdated sends and reaction markers move
-- nothing; a failure never aborts the message insert. messages_conversation_idx serves the
-- earlier-message check. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   create or replace function public.crm_inbox_status_follow() … with migration
--     20261227000110_inbox_status.sql's body, verbatim.

set local lock_timeout = '5s';

create or replace function public.crm_inbox_status_follow() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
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
    set status = 'open', snoozed_until = null, closed_at = null
    where c.id = new.conversation_id and c.status <> 'open' and new.created_by is not null
      and not exists (select 1 from public.messages m
        where m.conversation_id = new.conversation_id and m.id <> new.id);
  if found then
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
