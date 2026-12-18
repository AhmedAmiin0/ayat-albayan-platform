-- Lesson book marks (docs/74 «Report»): the rings the lesson teacher placed on a book page in the
-- room, saved in one batch from «أضف العلامات إلى تقرير الحلقة». The report form pre-fills one line
-- per book page; what the teacher keeps is copied into the report content (with the book's title),
-- so a disabled book's old reports keep its title.
--   lesson_page_marks: keyed by (lesson, student, the ring's own uuid from the room), as word
--   marks are per student: in a group lesson the same ring may go to each student's report, and
--   saving a ring again stores its newer kind and note.
--   x, y are 0–1 on the page image (any screen size); book_version pins the page's bytes.
--   page_mark_batches: the idempotency record of a save (rule 8); a replayed key writes nothing,
--   and a key reused for another lesson or student raises page_mark_key_reused (409).
-- save_page_marks writes both and enqueues lesson.page_marks.saved in one transaction (the outbox
-- of 20261123000100), service role only. Times UTC. Expand-only, idempotent.
--
-- MANUAL ROLLBACK (after the code rollback): drop function save_page_marks, tables
--   lesson_page_marks and page_mark_batches.

set local lock_timeout = '5s';

create table if not exists public.lesson_page_marks (
  id uuid not null,
  lesson_id uuid not null,
  student_id uuid not null,
  book_id uuid not null references public.lesson_books (id),
  book_version text not null check (book_version ~ '^[0-9a-f]{64}$'),
  page integer not null check (page between 1 and 2000),
  x real not null check (x between 0 and 1),
  y real not null check (y between 0 and 1),
  kind text not null check (kind in ('mistake', 'tajweed', 'note')),
  note text check (note is null or char_length(note) between 1 and 200),
  marked_by uuid not null references auth.users (id),
  marked_at timestamptz not null default now(),
  -- The report form reads a lesson's marks (by lesson, then student) and the composite FK
  -- cascades use the same leading columns: the key serves both.
  primary key (lesson_id, student_id, id),
  -- The student must be on the lesson; merge_students re-points lesson_students and marks follow.
  foreign key (lesson_id, student_id) references public.lesson_students (lesson_id, student_id)
    on delete cascade on update cascade
);

-- The book and author FKs get their own index.
create index if not exists lesson_page_marks_book_idx on public.lesson_page_marks (book_id);
create index if not exists lesson_page_marks_marked_by_idx on public.lesson_page_marks (marked_by);

create table if not exists public.page_mark_batches (
  idempotency_key uuid primary key,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  student_id uuid not null,
  saved int not null check (saved >= 0),
  created_at timestamptz not null default now()
);
create index if not exists page_mark_batches_lesson_idx on public.page_mark_batches (lesson_id);

alter table public.lesson_page_marks enable row level security;
alter table public.page_mark_batches enable row level security;

drop policy if exists lesson_page_marks_admin on public.lesson_page_marks;
create policy lesson_page_marks_admin on public.lesson_page_marks for select to authenticated
  using ((select public.is_admin()));
drop policy if exists lesson_page_marks_teacher_read on public.lesson_page_marks;
create policy lesson_page_marks_teacher_read on public.lesson_page_marks for select
  to authenticated using (public.is_my_lesson(lesson_id));
-- The family reads its child's marks only once that lesson's report reached it, as word marks.
drop policy if exists lesson_page_marks_family_read on public.lesson_page_marks;
create policy lesson_page_marks_family_read on public.lesson_page_marks for select
  to authenticated using (
    student_id in (select public.portal_student_ids())
    and exists (select 1 from public.portal_reports r
                where r.lesson_id = lesson_page_marks.lesson_id
                  and r.student_id = lesson_page_marks.student_id));

-- Writes go only through save_page_marks (service role): no client insert, update or delete.
revoke all on public.lesson_page_marks from anon, authenticated;
grant select on public.lesson_page_marks to authenticated;
grant all on public.lesson_page_marks to service_role;
revoke all on public.page_mark_batches from anon, authenticated;
grant all on public.page_mark_batches to service_role;

create or replace function public.save_page_marks(
  p_key uuid, p_lesson uuid, p_student uuid, p_by uuid, p_marks jsonb
) returns table (saved int, replayed boolean)
  language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare n int;
begin
  insert into public.page_mark_batches (idempotency_key, lesson_id, student_id, saved)
  values (p_key, p_lesson, p_student, 0)
  on conflict (idempotency_key) do nothing;
  if not found then
    if not exists (select 1 from public.page_mark_batches b
                   where b.idempotency_key = p_key and b.lesson_id = p_lesson
                     and b.student_id = p_student) then
      raise exception 'page_mark_key_reused' using errcode = 'P0001';
    end if;
    return query select b.saved, true from public.page_mark_batches b
      where b.idempotency_key = p_key;
    return;
  end if;
  -- A ring this student already has keeps its place; a newer kind or note replaces the old one,
  -- and an unchanged ring is not counted again.
  insert into public.lesson_page_marks as pm
    (id, lesson_id, student_id, book_id, book_version, page, x, y, kind, note, marked_by)
  select m.id, p_lesson, p_student, m.book_id, m.book_version, m.page, m.x, m.y, m.kind,
         nullif(m.note, ''), p_by
  from jsonb_to_recordset(p_marks)
    m (id uuid, book_id uuid, book_version text, page int, x real, y real, kind text, note text)
  on conflict (lesson_id, student_id, id) do update
    set kind = excluded.kind, note = excluded.note, marked_by = excluded.marked_by,
        marked_at = now()
    where (pm.kind, pm.note) is distinct from (excluded.kind, excluded.note);
  get diagnostics n = row_count;
  update public.page_mark_batches b set saved = n where b.idempotency_key = p_key;
  perform public.enqueue_domain_event('lesson.page_marks.saved',
    jsonb_build_object('lesson_id', p_lesson, 'student_id', p_student, 'batch_id', p_key), p_key);
  return query select n, false;
end;
$$;
revoke execute on function public.save_page_marks(uuid, uuid, uuid, uuid, jsonb)
  from public, anon, authenticated;
grant execute on function public.save_page_marks(uuid, uuid, uuid, uuid, jsonb) to service_role;
