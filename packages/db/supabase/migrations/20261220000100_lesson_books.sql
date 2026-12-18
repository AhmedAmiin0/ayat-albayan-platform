-- Lesson books (docs/74 «Library»): PDFs the academy uploads (Nour Al-Bayan first) that a teacher
-- opens in the live lesson as page images.
--
-- 1. lesson_books: one row per book. A PDF is stored once per version (the file's sha256) under
--    lesson-books/<id>/<version>/source.pdf; the render job writes <id>/<version>/pages/<n>.jpg,
--    thumbs/<n>.jpg and manifest.json beside it, so a page key never changes its bytes.
--    audience: all_teachers (every teacher), chosen (lesson_book_teachers), owner (the uploading
--    teacher's own book, books.upload_own). Nothing is deleted: disabling hides a book from every
--    picker, and a report keeps the book's title in its own content.
-- 2. lesson_book_teachers: the teachers of a «chosen» book.
-- 3. may_open_book(book, teacher): the one rule of who opens a book, read by the API and RLS.
-- 4. RLS: admins read everything; a teacher (only a teacher) reads the ready, enabled books open
--    to them. Clients never write: the API (service role) checks permissions, the upload and
--    the job's results.
-- 5. Bucket lesson-books: private, 60 MiB (books_max_mb's ceiling, under the files host's 64 MB
--    wall). A client uploads application/pdf only (the API signs source.pdf alone and checks its
--    first bytes); the JPEG pages and manifest.json are the job's own writes. No storage.objects
--    policy: the API signs every upload and every page read with the service role.
--
-- Expand only: two tables, one helper, one bucket. Idempotent. Times UTC.
--
-- MANUAL ROLLBACK (after the code rollback): drop function may_open_book(uuid, uuid), tables
--   lesson_book_teachers and lesson_books, and delete the bucket lesson-books once it is empty.

set local lock_timeout = '5s';

create table if not exists public.lesson_books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  kind text not null default 'pdf',
  status text not null default 'processing',
  failure_reason text,
  page_count integer,
  version text,
  audience text not null default 'chosen',
  owner_teacher_id uuid references public.teachers (id),
  enabled boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint lesson_books_title_check check (char_length(title) between 1 and 120),
  constraint lesson_books_kind_check check (kind in ('pdf')),
  constraint lesson_books_status_check check (status in ('processing', 'ready', 'failed')),
  constraint lesson_books_audience_check check (audience in ('all_teachers', 'chosen', 'owner')),
  constraint lesson_books_owner_check check ((audience = 'owner') = (owner_teacher_id is not null)),
  constraint lesson_books_version_check check (version is null or version ~ '^[0-9a-f]{64}$'),
  constraint lesson_books_pages_check check (page_count is null or page_count between 1 and 2000),
  constraint lesson_books_ready_check check (
    status <> 'ready' or (version is not null and page_count is not null)),
  constraint lesson_books_failure_check check (
    (status = 'failed') = (failure_reason is not null)
    and (failure_reason is null or char_length(failure_reason) <= 200))
);

comment on table public.lesson_books is
  'PDF books a teacher opens in the live lesson (docs/74); pages live in the lesson-books bucket.';

-- The library lists newest first; the teacher's own books and the creator FK have their own.
create index if not exists lesson_books_created_idx on public.lesson_books (created_at desc);
create index if not exists lesson_books_owner_idx
  on public.lesson_books (owner_teacher_id) where owner_teacher_id is not null;
create index if not exists lesson_books_created_by_idx on public.lesson_books (created_by);

create table if not exists public.lesson_book_teachers (
  book_id uuid not null references public.lesson_books (id) on delete cascade,
  teacher_id uuid not null references public.teachers (id) on delete cascade,
  primary key (book_id, teacher_id)
);
-- «Books open to this teacher» reads by teacher; the primary key serves the reads by book.
create index if not exists lesson_book_teachers_teacher_idx
  on public.lesson_book_teachers (teacher_id);

-- Ready, enabled and open to the teacher: every teacher, the chosen ones, or its own uploader.
create or replace function public.may_open_book(p_book uuid, p_teacher uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.lesson_books b
    where b.id = p_book and b.status = 'ready' and b.enabled
      and (b.audience = 'all_teachers'
        or (b.audience = 'owner' and b.owner_teacher_id = p_teacher)
        or (b.audience = 'chosen' and exists (
          select 1 from public.lesson_book_teachers t
          where t.book_id = b.id and t.teacher_id = p_teacher))))
$$;
revoke execute on function public.may_open_book(uuid, uuid) from public, anon, authenticated;
grant execute on function public.may_open_book(uuid, uuid) to service_role;

alter table public.lesson_books enable row level security;
alter table public.lesson_book_teachers enable row level security;

drop policy if exists lesson_books_admin_read on public.lesson_books;
create policy lesson_books_admin_read on public.lesson_books for select to authenticated
  using ((select public.is_admin()));

drop policy if exists lesson_books_teacher_read on public.lesson_books;
create policy lesson_books_teacher_read on public.lesson_books for select to authenticated
  using (status = 'ready' and enabled and (select public.my_teacher_id()) is not null and (
    audience = 'all_teachers'
    or (audience = 'owner' and owner_teacher_id = (select public.my_teacher_id()))
    or (audience = 'chosen' and exists (
      select 1 from public.lesson_book_teachers t
      where t.book_id = lesson_books.id and t.teacher_id = (select public.my_teacher_id())))));

drop policy if exists lesson_book_teachers_admin_read on public.lesson_book_teachers;
create policy lesson_book_teachers_admin_read on public.lesson_book_teachers for select
  to authenticated using ((select public.is_admin()));

drop policy if exists lesson_book_teachers_own_read on public.lesson_book_teachers;
create policy lesson_book_teachers_own_read on public.lesson_book_teachers for select
  to authenticated using (teacher_id = (select public.my_teacher_id()));

revoke all on public.lesson_books from anon, authenticated;
revoke all on public.lesson_book_teachers from anon, authenticated;
grant select on public.lesson_books to authenticated;
grant select on public.lesson_book_teachers to authenticated;
grant all on public.lesson_books to service_role;
grant all on public.lesson_book_teachers to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('lesson-books', 'lesson-books', false, 62914560, array['application/pdf', 'image/jpeg',
   'application/json'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
