-- Lesson resources (docs/72 Part 7 item 5): files, links and voice notes a teacher attaches to a
-- lesson before, during or after it. A file or voice note lives in the private lesson-resources
-- bucket under {lesson_id}/{uuid}.{ext}: never a name or phone in the path. A link is https only.
--
-- 1. lesson_resources: one row per resource; kind decides which columns are set (checks below).
--    Deleting is soft (deleted_at), so a card already posted to the chat keeps a row to point at.
--    card_posted_at makes the chat card listener idempotent (it claims the row before posting).
-- 2. RLS: the lesson's teacher reads and writes; the lesson's students and their guardians read the
--    live rows; admins and the lesson's salesperson read. The API (service role) is the real
--    writer and enforces the same rules, and it checks the uploaded object before a file row.
-- 3. An insert enqueues lesson_resource.added {resource_id, lesson_id} in the same transaction;
--    the event id is the resource id, so a repeat is a no-op (rule 8).
-- 4. Bucket lesson-resources: no storage.objects policy, as channel-media (20261117090300): the
--    API signs every upload and every read with the service role, so a deleted resource stays
--    unreadable to someone who kept its path, and each type's own cap is checked by the API.
--    The bucket's limit is the largest cap (20 MiB, PDFs); images and audio stop at 10 MiB.
--
-- Expand only: one new table, two helpers, one trigger, one bucket. Idempotent. Times UTC.
--
-- MANUAL ROLLBACK (after the code rollback): drop trigger lesson_resources_added, functions
--   lesson_resource_added() and is_my_portal_lesson(uuid), table lesson_resources, and delete the
--   bucket lesson-resources once it is empty.

set local lock_timeout = '5s';

create table if not exists public.lesson_resources (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  teacher_id uuid not null references public.teachers (id),
  kind text not null,
  title text not null,
  url text,
  storage_path text unique,
  mime text,
  size_bytes integer,
  duration_ms integer,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  card_posted_at timestamptz,
  constraint lesson_resources_kind_check check (kind in ('file', 'link', 'voice')),
  constraint lesson_resources_title_check check (char_length(title) between 1 and 120),
  constraint lesson_resources_link_check check (
    (kind = 'link') = (url is not null)
    and (url is null or (url ~ '^https://' and char_length(url) <= 2000))
    and (kind <> 'link' or (storage_path is null and mime is null and size_bytes is null))
  ),
  -- A file or voice row holds its whole object, inside its own lesson's folder.
  constraint lesson_resources_file_check check (
    (kind = 'link') = (storage_path is null)
    and (storage_path is null or (
      storage_path like lesson_id::text || '/%'
      and mime is not null and size_bytes between 1 and 20971520))
  ),
  constraint lesson_resources_voice_check check (
    (duration_ms is null or (kind = 'voice' and duration_ms between 0 and 3600000))
  )
);

comment on table public.lesson_resources is
  'Files, links and voice notes a teacher attaches to a lesson (docs/72 Part 7 item 5).';

-- The lesson screen lists a lesson's live resources newest first; the teacher's own list and the
-- FK lookups (teacher, creator) have their own.
create index if not exists lesson_resources_lesson_idx
  on public.lesson_resources (lesson_id, created_at desc) where deleted_at is null;
create index if not exists lesson_resources_teacher_idx
  on public.lesson_resources (teacher_id, created_at desc);
create index if not exists lesson_resources_created_by_idx
  on public.lesson_resources (created_by);

-- A portal login's lesson: one of its students attends it (portal_student_ids, migration 790).
create or replace function public.is_my_portal_lesson(p_lesson uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.lesson_students ls
                 where ls.lesson_id = p_lesson
                   and ls.student_id in (select public.portal_student_ids()))
$$;
revoke execute on function public.is_my_portal_lesson(uuid) from public, anon;
grant execute on function public.is_my_portal_lesson(uuid) to authenticated, service_role;

alter table public.lesson_resources enable row level security;

drop policy if exists lesson_resources_admin_read on public.lesson_resources;
create policy lesson_resources_admin_read on public.lesson_resources for select to authenticated
  using ((select public.is_admin()));

drop policy if exists lesson_resources_sales_read on public.lesson_resources;
create policy lesson_resources_sales_read on public.lesson_resources for select to authenticated
  using (public.is_my_sales_lesson(lesson_id));

drop policy if exists lesson_resources_teacher_read on public.lesson_resources;
create policy lesson_resources_teacher_read on public.lesson_resources for select to authenticated
  using (public.is_my_lesson(lesson_id));

drop policy if exists lesson_resources_teacher_insert on public.lesson_resources;
create policy lesson_resources_teacher_insert on public.lesson_resources for insert to authenticated
  with check (public.is_my_lesson(lesson_id)
    and teacher_id = (select public.my_teacher_id())
    and created_by = (select auth.uid()));

drop policy if exists lesson_resources_teacher_delete on public.lesson_resources;
create policy lesson_resources_teacher_delete on public.lesson_resources for update to authenticated
  using (public.is_my_lesson(lesson_id))
  with check (public.is_my_lesson(lesson_id));

drop policy if exists lesson_resources_family_read on public.lesson_resources;
create policy lesson_resources_family_read on public.lesson_resources for select to authenticated
  using (deleted_at is null and public.is_my_portal_lesson(lesson_id));

revoke all on public.lesson_resources from anon, authenticated;
grant select on public.lesson_resources to authenticated;
grant insert (lesson_id, teacher_id, kind, title, url, storage_path, mime, size_bytes,
  duration_ms, created_by) on public.lesson_resources to authenticated;
grant update (deleted_at) on public.lesson_resources to authenticated;
grant all on public.lesson_resources to service_role;

create or replace function public.lesson_resource_added() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.enqueue_domain_event(
    'lesson_resource.added',
    jsonb_build_object('resource_id', new.id, 'lesson_id', new.lesson_id),
    new.id);
  return new;
end;
$$;
revoke execute on function public.lesson_resource_added() from public, anon, authenticated;

drop trigger if exists lesson_resources_added on public.lesson_resources;
create trigger lesson_resources_added after insert on public.lesson_resources
  for each row execute function public.lesson_resource_added();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('lesson-resources', 'lesson-resources', false, 20971520,
   array['image/jpeg', 'image/png', 'image/webp', 'application/pdf',
         'audio/mp4', 'audio/aac', 'audio/mpeg', 'audio/ogg', 'audio/webm'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
