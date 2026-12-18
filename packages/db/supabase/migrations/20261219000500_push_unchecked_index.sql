-- PushReceiptsRepo.unchecked reads only the rows still waiting for an Expo receipt (ticket_ids not
-- empty, sent in the last 24 h), and settle() empties ticket_ids once a receipt is read. A partial
-- index holds only those rows, so it stays small while the table grows. The full sent_at index of
-- 20261219000200 held every row, and nothing else reads push_notifications.sent_at.
-- Plain create index: migrations run in a transaction.
--
-- MANUAL ROLLBACK:
--   create index if not exists push_notifications_sent_at_idx
--     on public.push_notifications (sent_at);
--   drop index if exists public.push_notifications_unchecked_idx;

set local lock_timeout = '5s';

create index if not exists push_notifications_unchecked_idx
  on public.push_notifications (sent_at) where ticket_ids <> '{}'::text[];

drop index if exists public.push_notifications_sent_at_idx;
