-- Which keys do the restored rows count on, and which of them are missing in the copy of the
-- Vault? Input: the names in that copy, one a line. Answer: `<red or warn>|<names>|<why>`; red is
-- a key the academy surely had, warn one that may as well live in the .env of the server.
-- Runs before sending-off.sql, which changes settings this reads.
create temp table vault_names (name text);
\copy vault_names from pstdin

create temp view vault_need as
with events as ( -- every save and every clear of a key was audited; the last one counts
  select 'integration:' || split_part(action, ':', 2) as name,
    split_part(action, ':', 1) = 'secret_set' as kept, 'red' as level, at, id
  from public.audit_log
  where entity = 'integration_config' and action ~ '^secret_(set|clear):'
  union all
  select case entity when 'wa_numbers' then 'wa_number:' else 'wa_meta_app:' end
      || entity_id || ':' || (after ->> 'name'),
    action = 'secret_set', 'red', at, id
  from public.audit_log
  where entity in ('wa_numbers', 'wa_meta_apps') and action in ('secret_set', 'secret_clear')
  union all -- the import audits its plan, also when it stopped half-way: a hint only
  select 'wa_number:' || (r.role ->> 'number_id') || ':' || s.part, true, 'warn', a.at, a.id
  from public.audit_log a
  cross join lateral jsonb_array_elements(a.after -> 'roles') r (role)
  cross join lateral jsonb_array_elements_text(r.role -> 'secrets') s (part)
  where a.entity = 'wa_numbers' and a.action = 'import' and r.role ->> 'number_id' is not null
), last_events as (
  select distinct on (name) name, kept, level from events order by name, at desc, id desc
), known as ( -- a number or an app that was deleted needs no key any more
  select 'integration:' || part as name
  from unnest(array[
    'WA_ACCESS_TOKEN', 'WA_APP_SECRET', 'WA_VERIFY_TOKEN', 'WA_CHAT_ACCESS_TOKEN',
    'WA_CHAT_APP_SECRET', 'LIVEKIT_API_KEY', 'LIVEKIT_API_SECRET', 'EXPO_ACCESS_TOKEN',
    'LIVEKIT_CLOUD_API_KEY', 'LIVEKIT_CLOUD_API_SECRET',
    'AGORA_APP_CERTIFICATE', 'AGORA_CUSTOMER_SECRET', 'AGORA_WEBHOOK_SECRET',
    'WEB_PUSH_VAPID_PRIVATE_KEY', 'KAPSO_API_KEY', 'KAPSO_WEBHOOK_SECRET', 'WACRM_API_KEY',
    'WACRM_WEBHOOK_SECRET', 'EVOLUTION_API_KEY', 'GOOGLE_CLIENT_SECRET', 'CALLS_TURN_SECRET',
    'GIPHY_API_KEY', 'STRIPE_API_KEY', 'STRIPE_WEBHOOK_SECRET', 'MINIO_SECRET_KEY'
  ]) part
  where public.integration_secret_key_ok(part)
  union all
  select 'wa_number:' || n.id || ':' || part
  from public.wa_numbers n, unnest(array[
    'access_token', 'app_secret', 'evolution_token', 'evolution_cloud_token',
    'evolution_proxy_password'
  ]) part
  where public.wa_number_secret_name_ok(part)
  union all
  select 'wa_meta_app:' || a.id || ':' || part
  from public.wa_meta_apps a, unnest(array['app_secret', 'verify_token', 'access_token']) part
  where public.wa_meta_app_secret_name_ok(part)
  union all
  select 'google:refresh_token'
), config as (
  select key, value from public.integration_config where value <> ''
), number as (
  select n.*, a.id as app
  from public.wa_numbers n
  left join public.wa_meta_apps a on a.id = n.meta_app_id and a.enabled
  where n.enabled
    and exists (select from public.settings where key = 'comms_source' and value = '"module"')
), need (any_of, level, why) as (
  select array[name], level, 'saved in the app, never cleared'
  from last_events
  where kept and name in (select name from known)
  union all
  select array['google:refresh_token'], 'red', 'the Google account is connected'
  from public.google_account
  where status = 'connected'
  union all
  select array_remove(
      array['wa_number:' || id || ':access_token', 'wa_meta_app:' || app || ':access_token'],
      null),
    case when is_default then 'red' else 'warn' end, 'an enabled Meta number sends with it'
  from number
  where provider = 'meta' and purpose <> 'calls'
  union all
  select case evolution_mode
      when 'cloud' then array[
        'wa_number:' || id || ':evolution_cloud_token', 'wa_number:' || id || ':evolution_token']
      else array['wa_number:' || id || ':evolution_token'] end,
    case when is_default then 'red' else 'warn' end, 'an enabled Evolution number sends with it'
  from number
  where provider = 'evolution'
  union all
  select array['wa_number:' || id || ':evolution_proxy_password'], 'warn',
    'the proxy of an Evolution number has a user name'
  from number
  where evolution_config #>> '{proxy,enabled}' = 'true'
    and coalesce(evolution_config #>> '{proxy,username}', '') <> ''
  union all
  select array['integration:' || pair.key], 'warn', 'the setting ' || pair.setting || ' is filled'
  from config
  join (values -- setting, key
    ('LIVEKIT_URL', 'LIVEKIT_API_KEY'), ('LIVEKIT_URL', 'LIVEKIT_API_SECRET'),
    ('LIVEKIT_CLOUD_URL', 'LIVEKIT_CLOUD_API_KEY'),
    ('LIVEKIT_CLOUD_URL', 'LIVEKIT_CLOUD_API_SECRET'),
    ('AGORA_APP_ID', 'AGORA_APP_CERTIFICATE'), ('AGORA_APP_ID', 'AGORA_WEBHOOK_SECRET'),
    ('AGORA_CUSTOMER_ID', 'AGORA_CUSTOMER_SECRET'),
    ('WEB_PUSH_VAPID_PUBLIC_KEY', 'WEB_PUSH_VAPID_PRIVATE_KEY'),
    ('GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'), ('CALLS_TURN_URLS', 'CALLS_TURN_SECRET'),
    ('EVOLUTION_API_BASE', 'EVOLUTION_API_KEY'), ('KAPSO_API_BASE', 'KAPSO_API_KEY'),
    ('KAPSO_API_BASE', 'KAPSO_WEBHOOK_SECRET'), ('WACRM_API_BASE', 'WACRM_API_KEY'),
    ('WACRM_API_BASE', 'WACRM_WEBHOOK_SECRET'), ('MINIO_ACCESS_KEY', 'MINIO_SECRET_KEY')
  ) as pair (setting, key) on pair.setting = config.key
  union all
  select array['integration:' || part], 'warn', 'online payment is switched on'
  from config, unnest(array['STRIPE_API_KEY', 'STRIPE_WEBHOOK_SECRET']) part
  where config.key = 'STRIPE_ENABLED' and config.value = 'true'
)
-- min: a key that is red for one reason and warn for another is red.
select any_of, min(level) as level, string_agg(distinct why, '; ') as why
from need
group by any_of;

select level, array_to_string(any_of, ' or '), why
from vault_need
where not exists (select from vault_names v where v.name = any (any_of))
order by 1, 2;
