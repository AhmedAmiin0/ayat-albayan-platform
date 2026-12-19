-- The ring from the lesson room (docs/76 §9): one row per ring, written only by the API (service
-- role), inside the lesson's own time.
--   direction: the teacher rings the student's family, or the student rings the teacher.
--   seq 1 or 2: the unique key (lesson, student, direction, seq) is the limit of two rings per
--   lesson, per student, per direction (§9.3), so two taps at once never make a third; its
--   leading lesson_id also serves the reads by lesson.
--   expires_at: 30 s on the database clock (§9.5), never the API's.
--   answer / answered_at / answered_by: the first callee's answer (§9.8); set together or not at all.
-- student_id has no cascade: lesson_students (every ring's student is on the lesson) holds a
-- student the same way, and merge_students re-points it like every single-column student FK.
-- Trigger: an answer enqueues lesson_ring.answered {ring_id, lesson_id} in the same transaction
-- (outbox of 20261123000100); the event id is the md5 of kind and ring id shaped as a version 5
-- uuid (as 20261218000220), so a repeat is a no-op.
-- Realtime: the table joins supabase_realtime, so the caller's screen re-reads its ring state
-- through the API on an UPDATE (a nudge, as wa_calls, docs/28).
-- RLS: a login reads only the rings it made (caller_profile_id); the API writes with the service
-- role; anon and authenticated may not write. Expand-only, idempotent.
--
-- MANUAL ROLLBACK (roll the API back first: it reads and writes this table on every ring):
--   alter publication supabase_realtime drop table public.lesson_rings;
--   drop trigger if exists lesson_rings_answered on public.lesson_rings;
--   drop function if exists public.lesson_ring_answered();
--   drop table if exists public.lesson_rings;

set local lock_timeout = '5s';

create table if not exists public.lesson_rings (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  student_id uuid not null references public.students (id),
  direction text not null check (direction in ('teacher_to_family', 'family_to_teacher')),
  seq smallint not null check (seq between 1 and 2),
  caller_profile_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 seconds',
  answer text check (answer in ('joined', 'declined')),
  answered_at timestamptz,
  answered_by uuid references public.profiles (id) on delete set null,
  constraint lesson_rings_pair_seq_key unique (lesson_id, student_id, direction, seq),
  constraint lesson_rings_answered_check check ((answer is null) = (answered_at is null))
);

-- The RLS policy reads by caller; the student and answerer FKs get their own index.
create index if not exists lesson_rings_caller_idx on public.lesson_rings (caller_profile_id);
create index if not exists lesson_rings_student_idx on public.lesson_rings (student_id);
create index if not exists lesson_rings_answered_by_idx on public.lesson_rings (answered_by)
  where answered_by is not null;

alter table public.lesson_rings enable row level security;
revoke all on public.lesson_rings from anon, authenticated;
grant select on public.lesson_rings to authenticated;
grant all on public.lesson_rings to service_role;
drop policy if exists lesson_rings_select_own on public.lesson_rings;
create policy lesson_rings_select_own on public.lesson_rings for select to authenticated
  using (caller_profile_id = (select auth.uid()));

create or replace function public.lesson_ring_answered() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  v_hash text := md5('lesson_ring.answered:' || new.id::text);
begin
  -- Version nibble 5 and variant bits 10xx: the API parses event ids as RFC 4122 uuids.
  v_hash := overlay(v_hash placing '5' from 13 for 1);
  v_hash := overlay(v_hash placing to_hex((('x' || substr(v_hash, 17, 2))::bit(8)::int & 63) | 128)
    from 17 for 2);
  perform public.enqueue_domain_event('lesson_ring.answered',
    jsonb_build_object('ring_id', new.id, 'lesson_id', new.lesson_id), v_hash::uuid);
  return new;
end;
$$;

revoke execute on function public.lesson_ring_answered() from public, anon, authenticated;

drop trigger if exists lesson_rings_answered on public.lesson_rings;
create trigger lesson_rings_answered
  after update of answer on public.lesson_rings
  for each row when (old.answer is null and new.answer is not null)
  execute function public.lesson_ring_answered();

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'lesson_rings'
     ) then
    alter publication supabase_realtime add table public.lesson_rings;
  end if;
end
$$;
