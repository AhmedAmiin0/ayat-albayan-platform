-- module: hr
-- The papers list asks which files of a bucket have a copy on Google Drive, in any folder
-- (docs/81-hr.md §6). The primary key of drive_backup_objects begins with the folder, so that
-- question needs its own index. Expand only, idempotent.
--
-- MANUAL ROLLBACK (after the code rollback): drop index drive_backup_objects_key_idx.

set local lock_timeout = '5s';

create index if not exists drive_backup_objects_key_idx
  on public.drive_backup_objects (bucket, key);
