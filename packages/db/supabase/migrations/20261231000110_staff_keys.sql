-- module: hr
-- The staff permissions (docs/81-hr.md §4) for the admin system role. No other role gets one: the
-- office grants them, and a department's leader needs none (the API reads the department).
-- Idempotent and expand-only: rows only.
--
-- MANUAL ROLLBACK (after the code rollback):
--   delete from public.role_permissions
--   where permission like 'staff.%' or permission like 'staffpay.%';

set local lock_timeout = '5s';

insert into public.role_permissions (role_id, permission)
select r.id, 'staff.read' from public.roles r where r.is_system and r.key = 'admin'
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'staff.write' from public.roles r where r.is_system and r.key = 'admin'
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'staff.papers' from public.roles r where r.is_system and r.key = 'admin'
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'staff.leave' from public.roles r where r.is_system and r.key = 'admin'
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'staff.health' from public.roles r where r.is_system and r.key = 'admin'
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'staffpay.read' from public.roles r where r.is_system and r.key = 'admin'
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'staffpay.write' from public.roles r where r.is_system and r.key = 'admin'
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'staffpay.approve' from public.roles r where r.is_system and r.key = 'admin'
on conflict do nothing;
