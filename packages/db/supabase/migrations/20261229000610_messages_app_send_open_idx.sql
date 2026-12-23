-- The app-send expiry sweep (AppSendExpiryRepo.settled, on every sender tick) asks for outbound
-- rows still queued or failed with no wamid whose app_send_until has passed, oldest first. The
-- only index, messages_app_send_idx (phone_e164, app_send_until), leads with the phone and keeps
-- every app-sent row ever (app_send_until stays after the send), so the sweep scanned and sorted
-- all of them. This one holds only the rows still waiting for their echo: a sent row leaves it.
-- Plain create index (inside the migration transaction: no CONCURRENTLY), as 20261028000922:
-- the partial predicate keeps the build to one heap scan under a short SHARE lock, once, at deploy.
-- Idempotent.

set local lock_timeout = '5s';

create index if not exists messages_app_send_open_idx on public.messages (app_send_until)
  where app_send_until is not null and wa_message_id is null and direction = 'outbound'
    and status in ('queued', 'failed');

-- MANUAL ROLLBACK:
--   drop index if exists public.messages_app_send_open_idx;
