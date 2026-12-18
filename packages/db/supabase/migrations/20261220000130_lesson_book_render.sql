-- Lesson book render queue and events (docs/74 «PDF to pages»), on top of 20261220000100.
--
-- 1. source_path / files_path: the stored paths the API keeps (a «minio:» marker when the object
--    lives in MinIO, docs/45): the uploaded PDF, and the <id>/<version> folder the render job
--    wrote pages/<n>.jpg, thumbs/<n>.jpg and manifest.json into.
-- 2. The queue is the row itself, like lesson_reports.pdf_status: «uploaded» or «retry» stamps
--    render_queued_at; the job claims a processing row by stamping render_claimed_at (one claim
--    per book and version, the job's singleton key book:<id>:<version>), and ends it ready or
--    failed. A claim older than the job's stale limit is claimed again (a crash, a deploy).
-- 3. lesson_book.updated {book_id} is enqueued when a book is created or its status, switch,
--    title or teachers change, so the admin library refreshes without polling (ids only).
-- 4. assign_lesson_book: the audience and its teachers in one transaction (never half a list).
-- 5. lesson_room_books: the ready, enabled books open to one teacher, newest first, by
--    may_open_book itself, so the room's list and the page check share one rule.
--
-- Expand only: four nullable columns, one index, two functions, one trigger. Idempotent. UTC.
--
-- MANUAL ROLLBACK (after the code rollback): drop trigger lesson_books_changed, functions
--   lesson_book_changed(), assign_lesson_book(uuid, text, uuid[]) and lesson_room_books(uuid),
--   index lesson_books_render_queue_idx, and columns source_path, files_path, render_queued_at
--   and render_claimed_at of lesson_books.

set local lock_timeout = '5s';

alter table public.lesson_books
  add column if not exists source_path text,
  add column if not exists files_path text,
  add column if not exists render_queued_at timestamptz,
  add column if not exists render_claimed_at timestamptz;

-- The job's idle read: a processing book that was uploaded (few rows, ever).
create index if not exists lesson_books_render_queue_idx
  on public.lesson_books (render_queued_at)
  where status = 'processing' and render_queued_at is not null;

create or replace function public.lesson_book_changed() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.enqueue_domain_event('lesson_book.updated',
    jsonb_build_object('book_id', new.id));
  return new;
end;
$$;
revoke execute on function public.lesson_book_changed() from public, anon, authenticated;

drop trigger if exists lesson_books_changed on public.lesson_books;
create trigger lesson_books_changed after insert or update of status, enabled, title
  on public.lesson_books
  for each row execute function public.lesson_book_changed();

-- p_audience all_teachers clears the list; chosen keeps exactly p_teachers. An own book (owner)
-- is never reassigned: book_is_own. An unknown book: book_not_found.
create or replace function public.assign_lesson_book(
  p_book uuid, p_audience text, p_teachers uuid[]
) returns void
  language plpgsql security definer set search_path = '' as $$
declare v_audience text;
begin
  select b.audience into v_audience from public.lesson_books b where b.id = p_book for update;
  if not found then
    raise exception 'book_not_found' using errcode = 'P0001';
  end if;
  if v_audience = 'owner' or p_audience not in ('all_teachers', 'chosen') then
    raise exception 'book_is_own' using errcode = 'P0001';
  end if;
  update public.lesson_books set audience = p_audience, updated_at = now() where id = p_book;
  delete from public.lesson_book_teachers t where t.book_id = p_book;
  if p_audience = 'chosen' then
    insert into public.lesson_book_teachers (book_id, teacher_id)
    select p_book, x from unnest(p_teachers) as x on conflict do nothing;
  end if;
  perform public.enqueue_domain_event('lesson_book.updated',
    jsonb_build_object('book_id', p_book));
end;
$$;
revoke execute on function public.assign_lesson_book(uuid, text, uuid[])
  from public, anon, authenticated;
grant execute on function public.assign_lesson_book(uuid, text, uuid[]) to service_role;

create or replace function public.lesson_room_books(p_teacher uuid)
  returns table (id uuid, title text, version text, page_count int, created_at timestamptz)
  language sql stable security definer set search_path = '' as $$
  select b.id, b.title, b.version, b.page_count, b.created_at
  from public.lesson_books b
  where b.status = 'ready' and b.enabled and public.may_open_book(b.id, p_teacher)
  order by b.created_at desc
  limit 500
$$;
revoke execute on function public.lesson_room_books(uuid) from public, anon, authenticated;
grant execute on function public.lesson_room_books(uuid) to service_role;
