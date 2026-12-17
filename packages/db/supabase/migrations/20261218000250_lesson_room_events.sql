-- Lesson room events (docs/72 Part 7 item 4): the chat's running-lesson banner and its lesson
-- started / ended bubbles are driven by domain events, not polling.
-- lesson_room.started: the first time a teacher's identity enters the lesson's room
-- (classroom_participants.entered_at set by the LiveKit webhook, migration 20261117100110).
-- lesson_room.ended: lessons.room_ended_at set (end for everyone, migration 20261117100100).
-- Enqueued in the same transaction as the change (enqueue_domain_event, migration 20261123000100).
-- The event id is derived from (kind, lesson, the lesson's start), so each run of a lesson has one
-- of each kind: a rejoin, a second teacher window or a retried webhook enqueues nothing new, while
-- a lesson moved by edit_lesson_time (room_ended_at reset) starts and ends again at its new time.
-- Triggers only; RLS and grants unchanged (the functions are security definer, owned by postgres,
-- callable by no client). Idempotent, expand-only.
--
-- MANUAL ROLLBACK (after the code rollback):
--   drop trigger if exists classroom_participants_room_started on public.classroom_participants;
--   drop trigger if exists lessons_room_ended on public.lessons;
--   drop function if exists public.lesson_room_event_id(text, uuid, timestamptz);
--   drop function if exists public.domain_event_id(text);  (after 20261218000260 is rolled back)
--   drop function if exists public.enqueue_lesson_room_started();
--   drop function if exists public.enqueue_lesson_room_ended();

set local lock_timeout = '5s';

-- A derived event id: md5 of the key with version nibble 5 and variant bits 10xx, because the API
-- parses event ids as RFC 4122 uuids and parks any other id unread.
create or replace function public.domain_event_id(p_key text) returns uuid
  language sql immutable set search_path = '' as $$
  select overlay(overlay(h placing '5' from 13 for 1)
    placing to_hex((('x' || substr(h, 17, 2))::bit(8)::int & 63) | 128) from 17 for 2)::uuid
  from (select md5(p_key) as h) d;
$$;

-- The start as epoch seconds: one text per instant whatever the session's time zone or datestyle.
create or replace function public.lesson_room_event_id(
  p_kind text, p_lesson_id uuid, p_starts_at timestamptz) returns uuid
  language sql immutable set search_path = '' as $$
  select public.domain_event_id(
    p_kind || ':' || p_lesson_id::text || ':' || extract(epoch from p_starts_at)::text);
$$;

create or replace function public.enqueue_lesson_room_started() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.enqueue_domain_event(
    'lesson_room.started',
    jsonb_build_object('lesson_id', new.lesson_id),
    public.lesson_room_event_id('lesson_room.started', new.lesson_id, l.starts_at))
  from public.lessons l where l.id = new.lesson_id;
  return null;
end;
$$;

create or replace function public.enqueue_lesson_room_ended() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.enqueue_domain_event(
    'lesson_room.ended',
    jsonb_build_object('lesson_id', new.id),
    public.lesson_room_event_id('lesson_room.ended', new.id, new.starts_at));
  return null;
end;
$$;

revoke execute on function public.domain_event_id(text) from public, anon, authenticated;
revoke execute on function public.lesson_room_event_id(text, uuid, timestamptz)
  from public, anon, authenticated;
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
