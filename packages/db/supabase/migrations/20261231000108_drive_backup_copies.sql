-- module: hr
-- The papers list says which papers have a copy on Google Drive, or may have one (docs/81-hr.md §6).
--   * The recorded copies are asked for by bucket and key, in any folder. The primary key of
--     drive_backup_objects begins with the folder, so that question needs its own index.
--   * An archive that was started and never confirmed has no rows there, and may be on Drive all the
--     same. drive_backup_archives.with_staff_papers says whether its night took staff papers,
--     written when the archive starts. No archive before this one held any, so the rows that are
--     there keep the default.
-- Expand only, idempotent.
--
-- MANUAL ROLLBACK (after the code rollback): drop index drive_backup_objects_key_idx, then the
--   column drive_backup_archives.with_staff_papers.

set local lock_timeout = '5s';

create index if not exists drive_backup_objects_key_idx
  on public.drive_backup_objects (bucket, key);

alter table public.drive_backup_archives
  add column if not exists with_staff_papers boolean not null default false;
