-- Ring to join (docs/79 §2, §5).
--   1. lesson_rings: one row per ring of a lesson's other side. The day's cap lives in the key:
--      seq is the ring's number in (student, direction, academy day), 1..5 (the setting
--      lesson_call_daily_max allows at most 5), and unique (student_id, direction, academy_day,
--      seq) refuses the loser of two racing presses (23505, answered 409 daily_limit), so a third
--      ring can never start whatever the timing. The API computes seq = today's count + 1 and
--      refuses seq > lesson_call_daily_max before inserting.
--      decline_token_hash: sha256 hex of the single-use token in the call push; the token itself
--      is never stored. ends_at = created_at + lesson_call_ring_seconds: the missed job's cut.
--      (lesson_id, student_id) references lesson_students: the student must be on the lesson.
--   2. A trigger enqueues lesson_ring.updated {ring_id, lesson_id} on the insert and on every
--      state change, in the same transaction (the outbox of 20261123000100); the event id is
--      derived from (ring, state), so a replayed change enqueues nothing new (rule 8).
--   3. push_device_sessions.call_screen / full_screen_ok: the phone carries the native call
--      screen / may show it over the lock screen (Android 14+). Default false: no phone has
--      them until the app registers again after its update, so it gets the visible push.
-- RLS on, no policy and no client grant: the API's service role alone reads and writes rings.
-- Times UTC. Idempotent, expand-only.
--
-- Indexes: the unique key leads with student_id (the day's count and the student FK);
-- (lesson_id, state) serves the presence and lesson-end hooks and the composite lesson FK;
-- (ends_at) where ringing serves the missed job; caller_profile_id has its own for its FK.
--
-- MANUAL ROLLBACK (after the code rollback: the API reads call_screen on every push):
--   drop trigger if exists lesson_rings_event on public.lesson_rings;
--   drop function if exists public.lesson_rings_enqueue();
--   drop table if exists public.lesson_rings;
--   alter table public.push_device_sessions drop column if exists call_screen,
--     drop column if exists full_screen_ok;

set local lock_timeout = '5s';

create table if not exists public.lesson_rings (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  -- No cascade of its own: a ring goes with its lesson_students row (the key below), so
  -- clear:demo never sees a second path that deletes app rows.
  student_id uuid not null references public.students (id),
  direction text not null check (direction in ('to_student', 'to_teacher')),
  caller_profile_id uuid not null references public.profiles (id) on delete cascade,
  academy_day date not null,
  seq smallint not null check (seq between 1 and 5),
  state text not null default 'ringing'
    check (state in ('ringing', 'answered', 'declined', 'missed', 'cancelled')),
  decline_token_hash text not null check (decline_token_hash ~ '^[0-9a-f]{64}$'),
  ends_at timestamptz not null,
  created_at timestamptz not null default now(),
  ended_at timestamptz,
  constraint lesson_rings_day_seq_key unique (student_id, direction, academy_day, seq),
  constraint lesson_rings_ended_check check ((state = 'ringing') = (ended_at is null)),
  foreign key (lesson_id, student_id) references public.lesson_students (lesson_id, student_id)
    on delete cascade on update cascade
);
comment on table public.lesson_rings is
  'Ring to join (docs/79): one ring of a lesson''s other side; the unique day key caps the day.';

create index if not exists lesson_rings_lesson_state_idx
  on public.lesson_rings (lesson_id, state);
create index if not exists lesson_rings_ringing_ends_idx
  on public.lesson_rings (ends_at) where state = 'ringing';
create index if not exists lesson_rings_caller_idx
  on public.lesson_rings (caller_profile_id);

alter table public.lesson_rings enable row level security;
revoke all on public.lesson_rings from anon, authenticated;

create or replace function public.lesson_rings_enqueue() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.enqueue_domain_event('lesson_ring.updated',
    jsonb_build_object('ring_id', new.id, 'lesson_id', new.lesson_id),
    md5('lesson_ring.updated:' || new.id::text || ':' || new.state)::uuid);
  return new;
end $$;
revoke execute on function public.lesson_rings_enqueue() from public, anon, authenticated;

drop trigger if exists lesson_rings_event on public.lesson_rings;
create trigger lesson_rings_event
  after insert or update of state on public.lesson_rings
  for each row
  execute function public.lesson_rings_enqueue();

alter table public.push_device_sessions
  add column if not exists call_screen boolean not null default false,
  add column if not exists full_screen_ok boolean not null default false;
