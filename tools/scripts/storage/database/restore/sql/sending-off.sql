-- Stops everything a restored academy would send by itself (docs/backups.md). Run it after the rows
-- are in and BEFORE any api or worker starts. Plain SQL: it also runs in the project's SQL editor.
-- Safe to run again, deletes nothing: the values of before stay in restore_ops.sending_before (but
-- for heavy work, which stays ended, and for reports without a PDF, which stay quiet), and a second
-- run does not remember its own work.
-- Sending on again: first sending-on-worker.sql, last sending-on-switches.sql.
begin;

-- On the database the academy works with this would stop the academy, and hold for good what waits.
do $$
begin
  if exists (
    select from public.worker_lease
    where expires_at > clock_timestamp() and holder <> '00000000-0000-0000-0000-000000000000'
  ) then
    raise exception 'a worker runs on this database: stop it first, or this is the wrong address';
  end if;
end $$;

create schema if not exists restore_ops;
revoke all on schema restore_ops from public, anon, authenticated;
create table if not exists restore_ops.sending_before (
  kind text not null,
  key text not null,
  existed boolean not null,
  old_value jsonb,
  off_value jsonb,
  saved_at timestamptz not null default now(),
  primary key (kind, key)
);
alter table restore_ops.sending_before enable row level security;

-- The master lock: a worker that cannot take the lease starts no background job, not even a new
-- one that no switch below knows. An APP_ROLE that is empty does not ask for the lease.
insert into public.worker_lease (id, holder, expires_at)
values (1, '00000000-0000-0000-0000-000000000000', '2100-01-01T00:00:00Z')
on conflict (id) do update set holder = excluded.holder, expires_at = excluded.expires_at;

-- The api sends without the lease when a person or a webhook asks it to. The script relay does not
-- even ask messaging_enabled, so the only number that may get a WhatsApp message is one that no
-- country has. An integration value must be a real one: the api takes an empty one for «not set»
-- and falls back to its .env.
create temp table off_values (kind text, key text, value jsonb, primary key (kind, key))
  on commit drop;
insert into off_values (kind, key, value) values
  ('setting', 'messaging_enabled', 'false'),
  ('setting', 'auto_messages_enabled', 'false'),
  ('setting', 'google_sync_enabled', 'false'),
  ('setting', 'whatsapp_calls_enabled', 'false'),
  ('setting', 'lesson_attend_ring_enabled', 'false'),
  ('setting', 'lesson_call_enabled', 'false'),
  ('setting', 'meeting_max_minutes', '0'),
  ('setting', 'recording_retention_days', 'null'),
  ('integration', 'WA_ALLOWED_RECIPIENTS', '"+10000000000"'),
  ('integration', 'EXPO_API_BASE', '"https://sending-off.invalid"'),
  ('integration', 'WA_TEMPLATE_SYNC', '"false"'),
  ('integration', 'MINIO_DRIVE_BACKUP', '"false"'),
  ('integration', 'STRIPE_ENABLED', '"false"');

insert into restore_ops.sending_before (kind, key, existed, old_value, off_value)
select o.kind, o.key, coalesce(s.key, i.key) is not null,
  coalesce(s.value, to_jsonb(i.value)), o.value
from off_values o
left join public.settings s on o.kind = 'setting' and s.key = o.key
left join public.integration_config i on o.kind = 'integration' and i.key = o.key
on conflict do nothing;

insert into public.settings (key, value)
select key, value from off_values where kind = 'setting'
on conflict (key) do update set value = excluded.value
where settings.value is distinct from excluded.value;

insert into public.integration_config (key, value)
select key, value #>> '{}' from off_values where kind = 'integration'
on conflict (key) do update set value = excluded.value
where integration_config.value <> excluded.value;

-- Browsers: the api sends only to one that belongs to a session.
insert into restore_ops.sending_before (kind, key, existed, old_value)
select 'web_push', id::text, true, to_jsonb(session_id)
from public.web_push_subscriptions
where session_id is not null
on conflict do nothing;
update public.web_push_subscriptions set session_id = null where session_id is not null;

-- What waited in the night of the copy may have been sent since: it is held, and a person lets go
-- what is still right.
insert into restore_ops.sending_before (kind, key, existed, old_value)
select 'message', id::text, true, to_jsonb(next_attempt_at)
from public.messages
where direction = 'outbound' and status = 'queued'
  and next_attempt_at is distinct from '2100-01-01T00:00:00Z'
union all
select 'event', id::text, true, to_jsonb(next_attempt_at)
from public.domain_events
where processed_at is null and parked_at is null and next_attempt_at <> '2100-01-01T00:00:00Z'
on conflict do nothing;
update public.messages set next_attempt_at = '2100-01-01T00:00:00Z'
where direction = 'outbound' and status = 'queued'
  and next_attempt_at is distinct from '2100-01-01T00:00:00Z';
update public.domain_events set next_attempt_at = '2100-01-01T00:00:00Z'
where processed_at is null and parked_at is null and next_attempt_at <> '2100-01-01T00:00:00Z';

-- A report that waited for its PDF gets it once a worker runs, and nobody is told: the old platform
-- has done that since. The same for one whose PDF had failed or was never asked for, when a person
-- asks for it here. A copy from before the column has nothing to hold here.
do $$
begin
  if exists (select from information_schema.columns
             where table_schema = 'public' and table_name = 'lesson_reports'
               and column_name = 'paper_quiet') then
    update public.lesson_reports set paper_quiet = true
    where status = 'submitted' and pdf_status is distinct from 'ready' and not paper_quiet;
    perform public.ask_missing_report_papers();
  end if;
end $$;

-- Heavy work that can itself reach a person or another company is stopped for good: the old
-- platform may have done it since. Only the kinds named here go on; they write to our own rows and
-- files alone (reaches: 'inside' in their x.work.ts). A new kind is stopped until it is named.
do $$
begin
  if to_regclass('public.work_items') is not null then
    update public.work_items
       set state = 'stopped', code = 'restored', token = null, ended_at = now()
     where state = 'open' and kind <> all (array['report.paper']);
  end if;
end $$;

commit;

select kind, count(*) from restore_ops.sending_before group by kind order by kind;
