-- Sending on, step 2 of 2 (docs/backups.md, step 14): the switches and the browsers as they were
-- before sending-off.sql. The worker runs already, so from here on messages go out. A value that
-- somebody changed since is left alone.
-- Before it: the OLD system is stopped, the keys are in the Vault, the webhooks are checked.
-- After it: restart the api and the worker, they keep integration values for a minute or more.
-- What waited in the copy stays held: sending-held.sql shows it, sending-held-go.sql lets it go.
begin;

update public.settings s set value = b.old_value
from restore_ops.sending_before b
where b.kind = 'setting' and b.existed and s.key = b.key and s.value = b.off_value;
delete from public.settings s using restore_ops.sending_before b
where b.kind = 'setting' and not b.existed and s.key = b.key and s.value = b.off_value;

update public.integration_config i set value = b.old_value #>> '{}'
from restore_ops.sending_before b
where b.kind = 'integration' and b.existed
  and i.key = b.key and i.value = b.off_value #>> '{}';
delete from public.integration_config i using restore_ops.sending_before b
where b.kind = 'integration' and not b.existed
  and i.key = b.key and i.value = b.off_value #>> '{}';

-- A session that has ended since does not get its browser back.
update public.web_push_subscriptions w set session_id = x.id
from restore_ops.sending_before b
join auth.sessions x on x.id = (b.old_value #>> '{}')::uuid
where b.kind = 'web_push' and w.id::text = b.key and w.session_id is null;

delete from restore_ops.sending_before where kind in ('setting', 'integration', 'web_push');

commit;
