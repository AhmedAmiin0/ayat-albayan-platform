-- What our migrations make where a copy never reaches: `<kind>|<name>|<t or f>`, one a line.
-- Only the migrations put it back; `since` is the one that makes it, and what a migration would
-- have made that was set aside for an older copy is not asked for.
with wanted (kind, name, since) as (values
  ('publication', 'public.wa_calls', '20261026000740'),
  ('publication', 'public.channel_messages', '20261029000971'),
  ('policy', 'inbox_staff_read', '20261028000860'),
  ('policy', 'presence_watch', '20261030000985'),
  ('policy', 'presence_track', '20261030000985'),
  ('policy', 'hr_staff_read', '20261231000115'),
  ('extension', 'supabase_vault', '20261012000310'),
  ('extension', 'pg_trgm', '20261106000400'),
  ('extension', 'btree_gist', '20261231000100'),
  ('bucket', 'reports', '20261001000122'),
  ('bucket', 'report-attachments', '20261001000122'),
  ('bucket', 'receipts', '20261001000122'),
  ('bucket', 'invoices', '20261001000170'),
  ('bucket', 'wa-media', '20261001000170'),
  ('bucket', 'recordings', '20261001000189'),
  ('bucket', 'avatars', '20261012000370'),
  ('bucket', 'channel-media', '20261117090300'),
  ('bucket', 'lesson-resources', '20261218000300'),
  ('bucket', 'lesson-books', '20261220000100'),
  ('bucket', 'staff-papers', '20261231000104')
), found (kind, name) as (
  select 'publication', format('%s.%s', schemaname, tablename)
  from pg_catalog.pg_publication_tables where pubname = 'supabase_realtime'
  union all
  select 'policy', policyname::text
  from pg_catalog.pg_policies where schemaname = 'realtime' and tablename = 'messages'
  union all
  select 'extension', extname::text from pg_catalog.pg_extension
  union all
  select 'bucket', id from storage.buckets
)
select kind, name, exists (select from found f where f.kind = w.kind and f.name = w.name)
from wanted w
where since in (select version from supabase_migrations.schema_migrations)
order by kind, name;
