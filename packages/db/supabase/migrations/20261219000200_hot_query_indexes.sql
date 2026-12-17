-- Reads that scanned a whole table on production (pg_stat_statements + EXPLAIN, docs/04 §8):
--   * InboundCatchupRepo.newestInbound: the newest family message of one line or one number. By
--     line it read every messages row to return one; by number it walked every index entry of
--     the number (phone_e164 leads messages_inbound_phone_number_idx). Inbound only, like the
--     outbound sibling messages_external_line_idx.
--   * PushReceiptsRepo.unchecked: push_notifications by a sent_at window.
--   * Foreign keys of the tables past a thousand rows, so deleting or merging a parent row
--     (a guardian, a profile, a report, an import run) does not scan the child table.
-- Idempotent and expand-only.
--
-- MANUAL ROLLBACK: drop index if exists public.messages_inbound_line_idx,
--   public.messages_inbound_number_idx,
--   public.push_notifications_sent_at_idx, public.leads_assigned_to_idx,
--   public.leads_converted_guardian_idx, public.leads_created_by_idx,
--   public.audit_log_actor_idx, public.import_items_first_run_idx,
--   public.google_sync_items_report_idx;

set local lock_timeout = '5s';

create index if not exists messages_inbound_line_idx
  on public.messages (line, created_at desc) where direction = 'inbound';

create index if not exists messages_inbound_number_idx
  on public.messages (number_id, created_at desc) where direction = 'inbound';

create index if not exists push_notifications_sent_at_idx
  on public.push_notifications (sent_at);

create index if not exists leads_assigned_to_idx
  on public.leads (assigned_to) where assigned_to is not null;

create index if not exists leads_converted_guardian_idx
  on public.leads (converted_guardian_id) where converted_guardian_id is not null;

create index if not exists leads_created_by_idx
  on public.leads (created_by) where created_by is not null;

create index if not exists audit_log_actor_idx
  on public.audit_log (actor_id) where actor_id is not null;

create index if not exists import_items_first_run_idx
  on public.import_items (first_run_id) where first_run_id is not null;

create index if not exists google_sync_items_report_idx
  on public.google_sync_items (report_id) where report_id is not null;
