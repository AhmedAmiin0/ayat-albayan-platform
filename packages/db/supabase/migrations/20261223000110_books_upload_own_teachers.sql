-- Every teacher may upload a PDF during the lesson (docs/78 Part 1): books.upload_own is seeded to
-- the teacher system role (and the admin, who held it by hand). Uploads stay private to the
-- teacher (audience owner) unless an admin shares the book. Rows only; idempotent, expand-only.
--
-- MANUAL ROLLBACK (after the code rollback):
--   delete from public.role_permissions where permission = 'books.upload_own'
--     and role_id in (select id from public.roles where is_system and key = 'teacher');

set local lock_timeout = '5s';

insert into public.role_permissions (role_id, permission)
select r.id, 'books.upload_own' from public.roles r where r.is_system and r.key in ('admin', 'teacher')
on conflict do nothing;
