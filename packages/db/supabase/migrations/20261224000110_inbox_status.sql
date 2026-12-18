-- The CRM inbox status rules (docs/77-crm-inbox-plan, ownership rules). The same table as the pure
-- state machine in @ab/shared (conversation-status.ts); change both together:
--   inbound message  → 'pending' from any status; snoozed_until and closed_at cleared.
--   a person's reply (outbound, created_by set: every inbox send path) → 'open' only when the
--     chat was 'pending'; any other status stays.
--   an automated send (outbound, created_by null: lesson reports, reminders, codes, the
--     notification line, and replies typed outside the app) moves nothing.
--   a message created more than a day ago (history sync, the CRM history copy and import) moves
--     nothing, so a backfill never reopens or reorders chats.
-- Reaction, edit and revoke markers are not messages (message_is_reaction, as the preview and
-- the unread count) and move nothing.
--   1. crm_inbox_status_follow: AFTER INSERT on messages. messages_conversation_fill (migration
--      20261222000110) is BEFORE INSERT, so new.conversation_id is already set here. A failure
--      here never aborts the message insert: it is caught and raised as a warning, as the
--      phase 1 ensure function does.
--   2. crm_inbox_claim(conversation, profile): one conditional update, so of two claims at once
--      exactly one wins (the second waits on the row lock, then sees the assignee).
--   3. crm_inbox_wake(now): due snoozes back to open; now is the server's (the job passes it).
-- Service role only. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   drop trigger if exists messages_inbox_status on public.messages;
--   drop function if exists public.crm_inbox_status_follow(), public.crm_inbox_claim(uuid, uuid),
--     public.crm_inbox_wake(timestamptz);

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
    set status = 'open'
    where c.id = new.conversation_id and c.status = 'pending' and new.created_by is not null;
  return null;
exception when others then
  raise warning 'crm_inbox_status_follow: message % left the status as it was: % (%)',
    new.id, sqlerrm, sqlstate;
  return null;
end $$;

create or replace function public.crm_inbox_claim(p_conversation uuid, p_profile uuid)
returns boolean
  language plpgsql security definer set search_path = '' as $$
begin
  update public.conversations c
    set assignee_id = p_profile, assigned_at = now()
    where c.id = p_conversation and c.assignee_id is null;
  return found;
end $$;

create or replace function public.crm_inbox_wake(p_now timestamptz) returns setof uuid
  language sql security definer set search_path = '' as $$
  update public.conversations c
    set status = 'open', snoozed_until = null
    where c.status = 'snoozed' and c.snoozed_until <= p_now
  returning c.id
$$;

revoke all on function public.crm_inbox_status_follow() from public, anon, authenticated;
revoke all on function public.crm_inbox_claim(uuid, uuid) from public, anon, authenticated;
revoke all on function public.crm_inbox_wake(timestamptz) from public, anon, authenticated;
grant execute on function public.crm_inbox_claim(uuid, uuid) to service_role;
grant execute on function public.crm_inbox_wake(timestamptz) to service_role;

drop trigger if exists messages_inbox_status on public.messages;
create trigger messages_inbox_status after insert on public.messages
  for each row execute function public.crm_inbox_status_follow();
