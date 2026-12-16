-- Teacher meetings by permission (docs/72 Part 7 item 8): meetings.instant, meetings.invite_staff
-- and meetings.invite_students for the teacher and sales system roles (the admin holds every
-- grantable key), and for every custom role that already holds meetings.write, so no role loses
-- what the global teacher meeting switches gave it.
-- Idempotent and expand-only: rows only.

set local lock_timeout = '5s';

insert into public.role_permissions (role_id, permission)
select r.id, k.permission
from public.roles r
cross join (values ('meetings.instant'), ('meetings.invite_staff'), ('meetings.invite_students'))
  as k (permission)
where (r.is_system and r.key in ('admin', 'teacher', 'sales'))
   or (not r.is_system and exists (
     select 1 from public.role_permissions rp
     where rp.role_id = r.id and rp.permission = 'meetings.write'))
on conflict do nothing;

-- MANUAL ROLLBACK (after the code rollback):
--   delete from public.role_permissions
--   where permission in ('meetings.instant', 'meetings.invite_staff', 'meetings.invite_students');
