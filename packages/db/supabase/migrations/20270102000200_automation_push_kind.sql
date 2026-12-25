-- The bell and push of an automation that stopped itself (docs/77-crm-automations-plan rule 8):
-- push_kind 'automation_stopped', alone in its migration because a new enum value cannot be used
-- in the transaction that adds it. Only admins holding automation.manage get it (the API's
-- kind-permissions); the API's PushService sends it inline, keyed so it rings once per stop.
-- Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback):
--   The enum value stays (Postgres cannot drop one); first
--   delete from public.push_notifications where kind = 'automation_stopped'.

set local lock_timeout = '5s';

alter type public.push_kind add value if not exists 'automation_stopped';
