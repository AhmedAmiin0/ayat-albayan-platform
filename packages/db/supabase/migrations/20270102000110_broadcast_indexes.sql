-- The room of a sending number (docs/77-crm-campaigns-plan rule 7): its outbound rows by day,
-- read once per number per academy day. A plain create index inside the migration: writes to
-- messages wait for the build (measured in CI over a seeded table).
--   * wa_numbers.meta_daily_limit: the number's limit at Meta; null reads 250.
-- Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   drop index if exists public.messages_number_outbound_idx;
--   (wa_numbers.meta_daily_limit stays: a column holds an admin's value.)

set local lock_timeout = '5s';

create index if not exists messages_number_outbound_idx
  on public.messages (number_id, created_at) where direction = 'outbound';

alter table public.wa_numbers add column if not exists meta_daily_limit int
  check (meta_daily_limit between 250 and 1000000);
