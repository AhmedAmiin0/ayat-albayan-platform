-- module: hr
-- The five papers the academy starts with (docs/81-hr.md §6) and the bucket of the files:
-- private, 10 MiB, photo or PDF, with no storage.objects policy, since the API checks staff.papers,
-- writes the opening and signs the link with the service role. A kind the office renamed or changed
-- is left as it is. Expand only, idempotent.
--
-- MANUAL ROLLBACK (after the code rollback): delete from staff_paper_kinds where key is not null
--   and delete the bucket staff-papers once it is empty.

set local lock_timeout = '5s';

insert into public.staff_paper_kinds
  (key, name_ar, name_en, audience, required, remind_days, keep_months, position)
values
  ('contract', 'عقد العمل', 'Employment contract', 'everyone', true, '{60,30}', 60, 1),
  ('identity', 'الهوية', 'Identity document', 'everyone', true, '{30,7}', 12, 2),
  ('ijazah', 'إجازة علمية أو سند', 'Ijazah or sanad', 'teachers', true, '{}', null, 3),
  ('health_certificate', 'شهادة صحية', 'Health certificate', 'teachers', false, '{30}', null, 4),
  ('residence', 'إقامة', 'Residence permit', 'abroad', false, '{90,30,7}', 12, 5)
on conflict do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('staff-papers', 'staff-papers', false, 10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update set public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
