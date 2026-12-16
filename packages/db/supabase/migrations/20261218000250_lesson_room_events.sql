-- Lesson room events (docs/72 Part 7 item 4): the chat's running-lesson banner and its «بدأت
-- الحلقة» / «انتهت الحلقة» bubbles are driven by domain events, not polling.
-- lesson_room.started: the first time a teacher's identity enters the lesson's room
-- (classroom_participants.entered_at set by the LiveKit webhook, migration 20261117100110).
-- lesson_room.ended: lessons.room_ended_at set (end for everyone, migration 20261117100100).
-- Enqueued in the same transaction as the change (enqueue_domain_event, migration 20261123000100).
-- The event id is derived from (kind, lesson), so each lesson has one of each kind: a rejoin, a
-- second teacher window or a retried webhook enqueues nothing new.
-- Triggers only; RLS and grants unchanged (the functions are security definer, owned by postgres,
-- callable by no client). Idempotent, expand-only.
--
-- MANUAL ROLLBACK (after the code rollback):
--   drop trigger if exists classroom_participants_room_started on public.classroom_participants;
--   drop trigger if exists lessons_room_ended on public.lessons;
--   drop function if exists public.lesson_room_event_id(text, uuid);
--   drop function if exists public.enqueue_lesson_room_started();
--   drop function if exists public.enqueue_lesson_room_ended();

set local lock_timeout = '5s';

create or replace function public.lesson_room_event_id(p_kind text, p_lesson_id uuid) returns uuid
  language sql immutable set search_path = '' as $$
  select md5(p_kind || ':' || p_lesson_id::text)::uuid;
$$;

create or replace function public.enqueue_lesson_room_started() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.enqueue_domain_event(
    'lesson_room.started',
    jsonb_build_object('lesson_id', new.lesson_id),
    public.lesson_room_event_id('lesson_room.started', new.lesson_id));
  return null;
end;
$$;

create or replace function public.enqueue_lesson_room_ended() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.enqueue_domain_event(
    'lesson_room.ended',
    jsonb_build_object('lesson_id', new.id),
    public.lesson_room_event_id('lesson_room.ended', new.id));
  return null;
end;
$$;

revoke execute on function public.lesson_room_event_id(text, uuid) from public, anon, authenticated;
revoke execute on function public.enqueue_lesson_room_started() from public, anon, authenticated;
revoke execute on function public.enqueue_lesson_room_ended() from public, anon, authenticated;

drop trigger if exists classroom_participants_room_started on public.classroom_participants;
create trigger classroom_participants_room_started
  after insert or update of entered_at on public.classroom_participants
  for each row
  when (new.role = 'teacher' and new.entered_at is not null)
  execute function public.enqueue_lesson_room_started();

drop trigger if exists lessons_room_ended on public.lessons;
create trigger lessons_room_ended
  after update of room_ended_at on public.lessons
  for each row
  when (old.room_ended_at is null and new.room_ended_at is not null)
  execute function public.enqueue_lesson_room_ended();
