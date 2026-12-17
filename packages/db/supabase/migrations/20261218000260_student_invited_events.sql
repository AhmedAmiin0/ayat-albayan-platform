-- Meeting invite events (docs/72 Part 7 item 8): a student invited to a meeting finds a
-- meeting_invite card in their chat. A new meeting_invitees row of kind 'student' enqueues
-- meeting_invite.created {invitee_id, meeting_id} in the same transaction (enqueue_domain_event,
-- migration 20261123000100); the API's listener posts the card. The event id is derived from the
-- invitee row, so a row is announced once. Ids only: never the phone the row also holds.
-- A trigger only; RLS and grants unchanged (the function is security definer, callable by no
-- client). Idempotent, expand-only.
--
-- MANUAL ROLLBACK (after the code rollback):
--   drop trigger if exists meeting_invitees_student_invited on public.meeting_invitees;
--   drop function if exists public.enqueue_meeting_invite_created();

set local lock_timeout = '5s';

create or replace function public.enqueue_meeting_invite_created() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.enqueue_domain_event(
    'meeting_invite.created',
    jsonb_build_object('invitee_id', new.id, 'meeting_id', new.meeting_id),
    public.domain_event_id('meeting_invite.created:' || new.id::text));
  return null;
end;
$$;

revoke execute on function public.enqueue_meeting_invite_created() from public, anon, authenticated;

drop trigger if exists meeting_invitees_student_invited on public.meeting_invitees;
create trigger meeting_invitees_student_invited
  after insert on public.meeting_invitees
  for each row
  when (new.kind = 'student' and new.student_id is not null)
  execute function public.enqueue_meeting_invite_created();
