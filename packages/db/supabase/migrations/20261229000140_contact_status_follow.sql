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
-- Lock order, one for every writer of a chat: the per-phone advisory lock (850, hashtext(phone))
-- first, then the conversations row. A message that can move its chat (inbound or sent by a
-- person, unless it is a hidden row; or any message, automated or hidden too, on a chat that
-- never had a message: 'closed' with closed_at null) takes the phone's lock before its first
-- update, so it never holds the chat row while it waits for the lock that the thread summary
-- statement trigger, crm_contact_chat_ensure (a booking's guardian) and crm_contacts_merge take
-- first. An automated message on a chat that had messages takes no lock here, so a multi-row
-- automated insert never takes phone locks in row order. A hidden row (an edit, a delete or a
-- reaction, message_is_reaction) on such a chat takes none either: messages_markers_on_insert,
-- which fires after this trigger, updates its target message, while mark-as-read locks that
-- message first and then waits for the phone's lock in the thread summary trigger; holding the
-- lock here would make the two wait for each other (40P01). The lock is re-entrant; the
-- updates re-check their own conditions.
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

revoke all on function public.crm_inbox_status_follow() from public, anon, authenticated;
