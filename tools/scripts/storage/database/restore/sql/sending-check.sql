-- What could go out by itself now? `<what>|<answer>`, never a value: kept, how many rows stand in
-- the three queues · values, a print of what the switches change · ready, what is not held ·
-- switches, how many of those that were turned off are on · lease, held or free for a worker.
select 'kept', concat_ws(' ',
  (select count(*) from public.messages),
  (select count(*) from public.domain_events),
  (select count(*) from public.google_sync_items));

select 'values', concat_ws(' ',
  (select md5(coalesce(string_agg(key || value::text, ',' order by key), ''))
   from public.settings),
  (select md5(coalesce(string_agg(key || value, ',' order by key), ''))
   from public.integration_config),
  (select md5(coalesce(string_agg(concat_ws(' ', id, session_id), ',' order by id), ''))
   from public.web_push_subscriptions));

-- A report without its PDF tells its family once it is made, unless it is quiet.
\set loud 0
select exists (select from information_schema.columns
               where table_schema = 'public' and table_name = 'lesson_reports'
                 and column_name = 'paper_quiet') as papers \gset
\if :papers
select count(*) as loud from public.lesson_reports
where status = 'submitted' and pdf_status is distinct from 'ready' and not paper_quiet \gset
\endif

-- Heavy work that can itself reach somebody: every kind but those that sending-off.sql names.
\set reaching 0
select to_regclass('public.work_items') is not null as works \gset
\if :works
select count(*) as reaching from public.work_items
where state = 'open' and kind <> all (array['report.paper']) \gset
\endif

-- The three master switches are asked by name: this must not trust the list of what was turned off.
select 'ready',
  (select count(*) from public.messages
   where direction = 'outbound' and status = 'queued'
     and next_attempt_at is distinct from '2100-01-01T00:00:00Z')
  + (select count(*) from public.domain_events
     where processed_at is null and parked_at is null
       and next_attempt_at <> '2100-01-01T00:00:00Z')
  + (select count(*) from public.web_push_subscriptions where session_id is not null)
  + (select 3 - count(*) from public.settings
     where key in ('messaging_enabled', 'auto_messages_enabled', 'google_sync_enabled')
       and value = 'false'::jsonb)
  + :loud + :reaching;

select to_regclass('restore_ops.sending_before') is not null as remembered \gset
\if :remembered
select 'switches', count(*)
from restore_ops.sending_before b
left join public.settings s on b.kind = 'setting' and s.key = b.key
left join public.integration_config i on b.kind = 'integration' and i.key = b.key
where b.kind in ('setting', 'integration')
  and coalesce(s.value, to_jsonb(i.value)) is distinct from b.off_value;
\else
select 'switches', 'none';
\endif

-- As a worker would ask for it; the rollback gives it back.
begin;
select 'lease',
  case when public.take_worker_lease(gen_random_uuid(), 15000) is null then 'held' else 'free' end;
rollback;
