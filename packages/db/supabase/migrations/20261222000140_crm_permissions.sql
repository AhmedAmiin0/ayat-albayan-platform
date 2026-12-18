-- The CRM permission keys (docs/77 §5; catalog packages/catalog/src/permissions/catalog.crm.ts).
-- They only ADD rights: inbox.read, inbox.send, inbox.media and inbox.lists keep their meaning and
-- grants, and no role is created. System roles get the table's defaults (the admin row is listed
-- for readers: the system admin holds every grantable key in the API anyway). The system assistant
-- role holds no inbox key today, so it gains none. A custom role gains notes, close and AI
-- suggestions only when it already holds inbox.send (its closest existing grant); nothing that
-- would let it read beyond its own chats (read_all, claim) and no admin-only key.
-- Idempotent and expand-only: rows only.
--
-- MANUAL ROLLBACK (after the code rollback):
--   delete from public.role_permissions where permission in ('inbox.read_all', 'inbox.claim',
--     'inbox.assign', 'inbox.notes', 'inbox.close', 'inbox.ai_suggest', 'inbox.template_after_window', 'inbox.preview_as',
--     'contacts.read', 'contacts.edit', 'contacts.import', 'contacts.merge', 'tags.manage',
--     'fields.manage', 'pipeline.read', 'pipeline.move', 'pipeline.manage', 'broadcast.send',
--     'automation.manage', 'ai.manage', 'crm.dashboard', 'channels.manage', 'api.manage');

set local lock_timeout = '5s';

insert into public.role_permissions (role_id, permission)
select r.id, 'inbox.read_all' from public.roles r where r.is_system and r.key in ('admin', 'sales')
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'inbox.claim' from public.roles r where r.is_system and r.key in ('admin', 'sales')
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'inbox.assign' from public.roles r where r.is_system and r.key in ('admin')
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'inbox.notes' from public.roles r where r.is_system and r.key in ('admin', 'teacher', 'sales')
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'inbox.close' from public.roles r where r.is_system and r.key in ('admin', 'teacher', 'sales')
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'inbox.ai_suggest' from public.roles r where r.is_system and r.key in ('admin', 'teacher', 'sales')
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'inbox.template_after_window' from public.roles r where r.is_system and r.key in ('admin', 'sales')
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'inbox.preview_as' from public.roles r where r.is_system and r.key in ('admin')
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'contacts.read' from public.roles r where r.is_system and r.key in ('admin', 'sales')
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'contacts.edit' from public.roles r where r.is_system and r.key in ('admin', 'sales')
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'contacts.import' from public.roles r where r.is_system and r.key in ('admin')
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'contacts.merge' from public.roles r where r.is_system and r.key in ('admin')
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'tags.manage' from public.roles r where r.is_system and r.key in ('admin')
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'fields.manage' from public.roles r where r.is_system and r.key in ('admin')
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'pipeline.read' from public.roles r where r.is_system and r.key in ('admin', 'sales')
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'pipeline.move' from public.roles r where r.is_system and r.key in ('admin', 'sales')
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'pipeline.manage' from public.roles r where r.is_system and r.key in ('admin')
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'broadcast.send' from public.roles r where r.is_system and r.key in ('admin')
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'automation.manage' from public.roles r where r.is_system and r.key in ('admin')
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'ai.manage' from public.roles r where r.is_system and r.key in ('admin')
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'crm.dashboard' from public.roles r where r.is_system and r.key in ('admin')
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'channels.manage' from public.roles r where r.is_system and r.key in ('admin')
on conflict do nothing;
insert into public.role_permissions (role_id, permission)
select r.id, 'api.manage' from public.roles r where r.is_system and r.key in ('admin')
on conflict do nothing;

-- Custom roles: write-in-chat rights follow inbox.send.
insert into public.role_permissions (role_id, permission)
select rp.role_id, k.permission
from public.role_permissions rp
join public.roles r on r.id = rp.role_id and not r.is_system
cross join (values ('inbox.notes'), ('inbox.close'), ('inbox.ai_suggest')) as k (permission)
where rp.permission = 'inbox.send'
on conflict do nothing;
