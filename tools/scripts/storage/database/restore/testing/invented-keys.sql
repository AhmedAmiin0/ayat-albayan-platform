-- Saved keys that the invented rows of db-restore-check.yml ask for in other ways than by the audit
-- row of one save: vault-need.sql has a rule for each. After invented-rows.sql, as `postgres`.
\set sender 'f0000000-0000-4000-8000-000000000005'
\set robot 'f0000000-0000-4000-8000-000000000006'

begin;

-- The numbers send by themselves only in this mode. No audit row: the number itself asks for a key.
update public.settings set value = '"module"' where key = 'comms_source';
insert into public.wa_numbers (id, label, purpose, provider, phone_number_id, enabled, is_default,
  evolution_mode)
values
  (:'sender', 'رقم مرسل', 'notifications', 'meta', 'invented-sender', true, true, null),
  (:'robot', 'رقم إيفولوشن', 'chat', 'evolution', 'invented-robot', true, true, 'cloud');
select public.wa_number_secret_set(:'sender', 'access_token', 'invented sender');
select public.wa_number_secret_set(:'robot', 'evolution_token', 'invented robot');

update public.google_account set status = 'connected', connected_at = now();
select public.google_token_set('invented google');

-- The last event of a key counts: the first of these two is needed no more, the second is again.
select public.integration_secret_set('GIPHY_API_KEY', 'invented and cleared');
select public.integration_secret_clear('GIPHY_API_KEY');
select public.integration_secret_set('EXPO_ACCESS_TOKEN', 'invented and saved again');
insert into public.audit_log (at, entity, entity_id, action) values
  (now() - interval '9 minutes', 'integration_config', :'sender', 'secret_set:GIPHY_API_KEY'),
  (now() - interval '8 minutes', 'integration_config', :'sender', 'secret_clear:GIPHY_API_KEY'),
  (now() - interval '7 minutes', 'integration_config', :'sender', 'secret_clear:EXPO_ACCESS_TOKEN'),
  (now() - interval '6 minutes', 'integration_config', :'sender', 'secret_set:EXPO_ACCESS_TOKEN');

commit;
