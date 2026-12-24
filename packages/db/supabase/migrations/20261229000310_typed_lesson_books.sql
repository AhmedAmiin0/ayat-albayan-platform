-- Typed public domain books (docs/74 Phase 2), on top of 20261220000100..150 and 20261223000100.
--
-- 1. lesson_books.kind gains 'text': a typed book has no file, bucket or render job. Its version is
--    the sha256 of its text, and its page_count comes from the shared page split (8 verses a page).
-- 2. lesson_book_texts: one row per book version holding the text as jsonb, in the shape of the
--    files in docs/books/. A proofreading fix is a new version row; old rows stay, so an old mark
--    still reads its own word. RLS: admins read; clients read through the API (service role).
-- 3. lesson_page_marks: a mark is a spot (x, y, as before) or a word of a typed book (verse, half,
--    word and an optional letter index); lesson_page_marks_target_check keeps exactly one.
--    A highlight is always a spot.
-- 4. save_page_marks stores the word columns. lesson_room_books(uuid) now lists PDF books only,
--    so an API copy that predates typed books never lists one; lesson_room_books_of takes the
--    kinds the client shows.
--
-- Expand only: relaxed NOT NULLs, nullable columns, one table, replaced functions. Idempotent.
-- Checks are added NOT VALID then validated, so writes are not blocked while rows are scanned.
--
-- MANUAL ROLLBACK (after the code rollback): delete the word marks and the text books, drop table
--   lesson_book_texts, constraint lesson_page_marks_target_check and columns verse, half, word and
--   letter; set x and y not null; restore lesson_books_kind_check to ('pdf'), save_page_marks from
--   20261223000100 and lesson_room_books(uuid) from 20261220000130, drop lesson_room_books_of.

set local lock_timeout = '5s';

alter table public.lesson_books drop constraint if exists lesson_books_kind_check;
alter table public.lesson_books add constraint lesson_books_kind_check
  check (kind in ('pdf', 'text')) not valid;
alter table public.lesson_books validate constraint lesson_books_kind_check;

create table if not exists public.lesson_book_texts (
  book_id uuid not null references public.lesson_books (id) on delete cascade,
  version text not null check (version ~ '^[0-9a-f]{64}$'),
  body jsonb not null check (jsonb_typeof(body -> 'chapters') = 'array'),
  created_at timestamptz not null default now(),
  primary key (book_id, version)
);

comment on table public.lesson_book_texts is
  'The text of each version of a typed lesson book (docs/74 Phase 2), as in docs/books/*.json.';

alter table public.lesson_book_texts enable row level security;

drop policy if exists lesson_book_texts_admin_read on public.lesson_book_texts;
create policy lesson_book_texts_admin_read on public.lesson_book_texts for select
  to authenticated using ((select public.is_admin()));

revoke all on public.lesson_book_texts from anon, authenticated;
grant select on public.lesson_book_texts to authenticated;
grant all on public.lesson_book_texts to service_role;

alter table public.lesson_page_marks
  alter column x drop not null,
  alter column y drop not null,
  add column if not exists verse smallint,
  add column if not exists half smallint,
  add column if not exists word smallint,
  add column if not exists letter smallint;

alter table public.lesson_page_marks drop constraint if exists lesson_page_marks_target_check;
alter table public.lesson_page_marks add constraint lesson_page_marks_target_check check (
  case when x is not null
    then y is not null and verse is null and half is null and word is null and letter is null
    else y is null and kind <> 'highlight'
      and verse is not null and half is not null and word is not null
      and verse between 1 and 999 and half in (0, 1) and word between 0 and 63
      and (letter is null or letter between 0 and 63)
  end
) not valid;
alter table public.lesson_page_marks validate constraint lesson_page_marks_target_check;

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
  -- A mark keeps its place (spot or word); a newer kind, note, size or colour replaces the old
  -- one, and an unchanged mark is not counted again (20261223000100).
  insert into public.lesson_page_marks as pm
    (id, lesson_id, student_id, book_id, book_version, page, x, y, kind, note, w, h, color,
     verse, half, word, letter, marked_by)
  select m.id, p_lesson, p_student, m.book_id, m.book_version, m.page, m.x, m.y, m.kind,
         nullif(m.note, ''), m.w, m.h, m.color, m.verse, m.half, m.word, m.letter, p_by
  from jsonb_to_recordset(p_marks)
    m (id uuid, book_id uuid, book_version text, page int, x real, y real, kind text, note text,
       w real, h real, color text, verse smallint, half smallint, word smallint, letter smallint)
  on conflict (lesson_id, student_id, id) do update
    set kind = excluded.kind, note = excluded.note, w = excluded.w, h = excluded.h,
        color = excluded.color, marked_by = excluded.marked_by, marked_at = now()
    where (pm.kind, pm.note, pm.w, pm.h, pm.color)
      is distinct from (excluded.kind, excluded.note, excluded.w, excluded.h, excluded.color);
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

-- The old signature lists PDF books only, so an API copy that predates typed books never shows one.
create or replace function public.lesson_room_books(p_teacher uuid)
  returns table (id uuid, title text, version text, page_count int, created_at timestamptz)
  language sql stable security definer set search_path = '' as $$
  select b.id, b.title, b.version, b.page_count, b.created_at
  from public.lesson_books b
  where b.status = 'ready' and b.enabled and b.kind = 'pdf'
    and public.may_open_book(b.id, p_teacher)
  order by b.created_at desc
  limit 500
$$;
revoke execute on function public.lesson_room_books(uuid) from public, anon, authenticated;
grant execute on function public.lesson_room_books(uuid) to service_role;

create or replace function public.lesson_room_books_of(p_teacher uuid, p_kinds text[])
  returns table (id uuid, title text, kind text, version text, page_count int,
                 created_at timestamptz)
  language sql stable security definer set search_path = '' as $$
  select b.id, b.title, b.kind, b.version, b.page_count, b.created_at
  from public.lesson_books b
  where b.status = 'ready' and b.enabled and b.kind = any (p_kinds)
    and public.may_open_book(b.id, p_teacher)
  order by b.created_at desc
  limit 500
$$;
revoke execute on function public.lesson_room_books_of(uuid, text[])
  from public, anon, authenticated;
grant execute on function public.lesson_room_books_of(uuid, text[]) to service_role;
