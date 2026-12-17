-- Teacher meetings by permission (docs/72 Part 7 item 8): meetings.instant, meetings.invite_staff
-- and meetings.invite_students for the teacher and sales system roles (the admin holds every
-- grantable key), and for every custom role that already holds meetings.write, so no role loses
-- what the global teacher meeting switches gave it.
-- Idempotent and expand-only: rows only.

set local lock_timeout = '5s';

insert into public.role_permissions (role_id, permission)
select r.id, 'meetings.instant' from public.roles r where r.is_system and r.key in ('admin', 'teacher', 'sales')
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'meetings.invite_staff' from public.roles r where r.is_system and r.key in ('admin', 'teacher', 'sales')
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'meetings.invite_students' from public.roles r where r.is_system and r.key in ('admin', 'teacher', 'sales')
on conflict do nothing;

insert into public.role_permissions (role_id, permission)
select rp.role_id, k.permission
from public.role_permissions rp
join public.roles r on r.id = rp.role_id and not r.is_system
cross join (values ('meetings.instant'), ('meetings.invite_staff'), ('meetings.invite_students'))
  as k (permission)
where rp.permission = 'meetings.write'
on conflict do nothing;

-- MANUAL ROLLBACK (after the code rollback):
--   delete from public.role_permissions
--   where permission in ('meetings.instant', 'meetings.invite_staff', 'meetings.invite_students');
