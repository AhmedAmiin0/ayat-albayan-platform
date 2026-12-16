-- Shared Quran page (docs/73 «Saving and the report»): the words the lesson teacher marked in
-- the room, saved in one batch from the panel's save button. The report form pre-fills them;
-- what the teacher keeps is copied into the report content, so these rows are never edited.
--   lesson_word_marks: one row per (lesson, student, word, kind); a word key is surah:ayah:word.
--   word_mark_batches: the idempotency record of a save (rule 8); a replayed key writes nothing,
--   and a key reused for another lesson or student raises word_mark_key_reused (409).
-- save_word_marks writes both and enqueues lesson.word_marks.saved in one transaction (the outbox
-- of 20261123000100), service role only. Times UTC. Expand-only, idempotent.
--
-- Indexes: the unique key leads with (lesson_id, student_id), so it serves the reads by lesson and
-- the composite foreign key's cascades from lesson_students; no separate lesson_id index is added.
--
-- MANUAL ROLLBACK (after the code rollback): drop function save_word_marks, tables
-- lesson_word_marks and word_mark_batches.

set local lock_timeout = '5s';

create table if not exists public.lesson_word_marks (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null,
  student_id uuid not null,
  word text not null check (word ~ '^[0-9]{1,3}:[0-9]{1,3}:[0-9]{1,3}$'),
  kind text not null check (kind in ('mistake', 'tajweed', 'note')),
  marked_by uuid not null references auth.users (id),
  marked_at timestamptz not null default now(),
  -- The student must be on the lesson; merge_students re-points lesson_students and marks follow.
  foreign key (lesson_id, student_id) references public.lesson_students (lesson_id, student_id)
    on delete cascade on update cascade,
  unique (lesson_id, student_id, word, kind)
);

create table if not exists public.word_mark_batches (
  idempotency_key uuid primary key,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  student_id uuid not null,
  saved int not null check (saved >= 0),
  created_at timestamptz not null default now()
);
create index if not exists word_mark_batches_lesson_idx on public.word_mark_batches (lesson_id);

alter table public.lesson_word_marks enable row level security;
alter table public.word_mark_batches enable row level security;

-- The family reads its child's marks only once that lesson's report reached it (portal_reports:
-- submitted, sent, PDF ready), as it reads the report itself (20261027000790).
drop policy if exists lesson_word_marks_admin on public.lesson_word_marks;
create policy lesson_word_marks_admin on public.lesson_word_marks for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists lesson_word_marks_teacher_read on public.lesson_word_marks;
create policy lesson_word_marks_teacher_read on public.lesson_word_marks for select
  to authenticated using (public.is_my_lesson(lesson_id));
-- Writes go only through save_word_marks (service role), so a client can never skip the batch,
-- its idempotency record or its event: no insert policy and no insert grant.
drop policy if exists lesson_word_marks_teacher_write on public.lesson_word_marks;
drop policy if exists lesson_word_marks_family_read on public.lesson_word_marks;
create policy lesson_word_marks_family_read on public.lesson_word_marks for select
  to authenticated using (
    student_id in (select public.portal_student_ids())
    and exists (select 1 from public.portal_reports r
                where r.lesson_id = lesson_word_marks.lesson_id
                  and r.student_id = lesson_word_marks.student_id));

revoke all on public.lesson_word_marks from anon;
revoke insert, update, delete, truncate, references, trigger on public.lesson_word_marks
  from authenticated;
grant select on public.lesson_word_marks to authenticated;
-- The idempotency record is the API's alone: RLS on, no policy, no client grant.
revoke all on public.word_mark_batches from anon, authenticated;

create or replace function public.save_word_marks(
  p_key uuid, p_lesson uuid, p_student uuid, p_by uuid, p_marks jsonb
) returns table (saved int, replayed boolean)
  language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare n int;
begin
  insert into public.word_mark_batches (idempotency_key, lesson_id, student_id, saved)
  values (p_key, p_lesson, p_student, 0)
  on conflict (idempotency_key) do nothing;
  if not found then
    -- A replay is the same save only: a key reused for another lesson or student is refused,
    -- so it can neither report that save's count nor hide that nothing was written.
    if not exists (select 1 from public.word_mark_batches b
                   where b.idempotency_key = p_key and b.lesson_id = p_lesson
                     and b.student_id = p_student) then
      raise exception 'word_mark_key_reused' using errcode = 'P0001';
    end if;
    return query select b.saved, true from public.word_mark_batches b
      where b.idempotency_key = p_key;
    return;
  end if;
  insert into public.lesson_word_marks (lesson_id, student_id, word, kind, marked_by)
  select p_lesson, p_student, m.word, m.kind, p_by
  from jsonb_to_recordset(p_marks) m (word text, kind text)
  on conflict (lesson_id, student_id, word, kind) do nothing;
  get diagnostics n = row_count;
  update public.word_mark_batches b set saved = n where b.idempotency_key = p_key;
  perform public.enqueue_domain_event('lesson.word_marks.saved',
    jsonb_build_object('lesson_id', p_lesson, 'student_id', p_student, 'batch_id', p_key), p_key);
  return query select n, false;
end;
$$;
revoke execute on function public.save_word_marks(uuid, uuid, uuid, uuid, jsonb)
  from public, anon, authenticated;
grant execute on function public.save_word_marks(uuid, uuid, uuid, uuid, jsonb) to service_role;
