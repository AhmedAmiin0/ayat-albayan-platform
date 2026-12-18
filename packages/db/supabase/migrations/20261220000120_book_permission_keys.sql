-- Lesson book permissions (docs/74 «Library»): books.manage (upload for others, assign teachers,
-- rename, disable) for the admin system role; books.upload_own (a teacher's own books) is seeded
-- to no one, so teachers upload only once the admin grants it.
-- Idempotent and expand-only: rows only.
--
-- MANUAL ROLLBACK (after the code rollback):
--   delete from public.role_permissions where permission in ('books.manage', 'books.upload_own');

set local lock_timeout = '5s';

insert into public.role_permissions (role_id, permission)
select r.id, 'books.manage' from public.roles r where r.is_system and r.key = 'admin'
on conflict do nothing;
