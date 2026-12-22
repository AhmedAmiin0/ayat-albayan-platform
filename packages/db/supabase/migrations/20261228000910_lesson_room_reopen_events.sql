-- Lesson room reopen (the teacher or an admin undoes an end for everyone while the lesson time
-- runs: POST /lessons/:id/room/reopen clears lessons.room_ended_at).
-- 1. lesson_room.ended gets one event id per end: the id adds the room_ended_at instant to
--    (kind, lesson, start) of migration 20261218000250, so an end after a reopen in the same slot
--    is a new event and still cancels the rings and posts the chat card, while a retried trigger
--    for the same end stays one event.
-- 2. lesson_room.reopened: room_ended_at goes from set to null while starts_at stays the same. A
--    lesson moved by edit_lesson_time also resets room_ended_at, but it changes starts_at in the
--    same update, so a move is never a reopen. Its id pairs it with the end it undoes.
-- 3. The chat's one card per subject (index of 20261218000360) kept a lesson's ended card once per
--    run, so the card of an end after a reopen, and every reopen card after the first, would be
--    refused as already posted. The new index adds the card's end (ended_at) or reopen (reopen_id)
--    to the key: strictly wider, so every row the old index allowed it allows; it is built, then
--    the old one dropped. The build scans all of channel_messages and blocks chat writes while it
--    runs; at today's table size that is moments, so it builds in the transaction.
-- Enqueued in the same transaction as the change (enqueue_domain_event, migration 20261123000100).
-- Triggers and one index; RLS and grants unchanged (the functions are security definer, owned by
-- postgres, callable by no client). Idempotent; the only drop is the narrower index the wider one
-- replaces.
--
-- MANUAL ROLLBACK (after the code rollback):
--   recreate channel_messages_card_once_idx as in 20261218000360 (it fails while a channel holds
--   two ended cards of one run: delete the later ones first), then
--   drop index if exists public.channel_messages_card_once_v2_idx;
--   drop trigger if exists lessons_room_reopened on public.lessons;
--   drop function if exists public.enqueue_lesson_room_reopened();
--   then re-run the enqueue_lesson_room_ended() body of 20261218000250 (id from kind, lesson and
--   start), and drop function if exists public.lesson_room_end_event_id(text, uuid, timestamptz,
--   timestamptz);

set local lock_timeout = '5s';

-- Epoch seconds: one text per instant whatever the session's time zone or datestyle.
create or replace function public.lesson_room_end_event_id(
  p_kind text, p_lesson_id uuid, p_starts_at timestamptz, p_ended_at timestamptz) returns uuid
  language sql immutable set search_path = '' as $$
  select public.domain_event_id(
    p_kind || ':' || p_lesson_id::text || ':' || extract(epoch from p_starts_at)::text
      || ':' || extract(epoch from p_ended_at)::text);
$$;

create or replace function public.enqueue_lesson_room_ended() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.enqueue_domain_event(
    'lesson_room.ended',
    jsonb_build_object('lesson_id', new.id),
    public.lesson_room_end_event_id('lesson_room.ended', new.id, new.starts_at, new.room_ended_at));
  return null;
end;
$$;

create or replace function public.enqueue_lesson_room_reopened() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.enqueue_domain_event(
    'lesson_room.reopened',
    jsonb_build_object('lesson_id', new.id),
    public.lesson_room_end_event_id(
      'lesson_room.reopened', new.id, new.starts_at, old.room_ended_at));
  return null;
end;
$$;

revoke execute on function public.lesson_room_end_event_id(text, uuid, timestamptz, timestamptz)
  from public, anon, authenticated;
revoke execute on function public.enqueue_lesson_room_ended() from public, anon, authenticated;
revoke execute on function public.enqueue_lesson_room_reopened() from public, anon, authenticated;

drop trigger if exists lessons_room_reopened on public.lessons;
create trigger lessons_room_reopened
  after update of room_ended_at on public.lessons
  for each row
  when (old.room_ended_at is not null and new.room_ended_at is null
    and old.starts_at = new.starts_at)
  execute function public.enqueue_lesson_room_reopened();

create unique index if not exists channel_messages_card_once_v2_idx
  on public.channel_messages (
    channel_id,
    (card ->> 'type'),
    (coalesce(card ->> 'request_id', card ->> 'resource_id', card ->> 'meeting_id',
      card ->> 'lesson_id')),
    (coalesce(case when card ->> 'type' in ('lesson_started', 'lesson_ended', 'lesson_reopened')
      then card ->> 'starts_at' end, '')),
    (coalesce(card ->> 'ended_at', card ->> 'reopen_id', ''))
  )
  where kind = 'card';

drop index if exists public.channel_messages_card_once_idx;
