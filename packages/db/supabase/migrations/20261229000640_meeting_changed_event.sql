-- A family's running meeting (docs/81 §3).
-- 1. meeting.changed {meeting_id}: a meeting that ended, was cancelled or revoked, or moved. An
--    update of those columns enqueues it in the same transaction (enqueue_domain_event, migration
--    20261123000100) only when a value differs; a new title enqueues nothing. Each change is a new
--    event with an id of its own, so a meeting moved away and back is told twice; the listener
--    writes what the meeting is when it runs, so a repeat writes the same values.
-- 2. meeting_invitees by student: the running read starts from the student, and the index of
--    20261218000390 leads with the meeting. It builds in the transaction: the table is small.
-- A trigger and one index; RLS and grants unchanged (the function is security definer, callable by
-- no client). Idempotent, expand-only.
--
-- MANUAL ROLLBACK (the trigger first: before the code goes back, or together with it. The old code
-- does not know meeting.changed, sets such an event aside for good and alarms the admins):
--   drop trigger if exists meetings_changed on public.meetings;
--   drop function if exists public.enqueue_meeting_changed();
--   drop index if exists public.meeting_invitees_by_student_idx;

set local lock_timeout = '5s';

create index if not exists meeting_invitees_by_student_idx
  on public.meeting_invitees (student_id, meeting_id)
  where student_id is not null;

create or replace function public.enqueue_meeting_changed() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.enqueue_domain_event(
    'meeting.changed', jsonb_build_object('meeting_id', new.id));
  return null;
end;
$$;

revoke execute on function public.enqueue_meeting_changed() from public, anon, authenticated;

drop trigger if exists meetings_changed on public.meetings;
create trigger meetings_changed
  after update of ends_at, cancelled_at, revoked, starts_at, planned_end_at on public.meetings
  for each row
  when (old.ends_at is distinct from new.ends_at
    or old.cancelled_at is distinct from new.cancelled_at
    or old.revoked is distinct from new.revoked
    or old.starts_at is distinct from new.starts_at
    or old.planned_end_at is distinct from new.planned_end_at)
  execute function public.enqueue_meeting_changed();
