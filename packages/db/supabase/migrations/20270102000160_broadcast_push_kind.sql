-- The push of a held campaign (docs/77-crm-campaigns-plan rule 10): one bell and push per hold,
-- to who may send campaigns. Alone in its file: a new enum value cannot be used in the
-- transaction that adds it.
-- Idempotent.
--
-- MANUAL ROLLBACK: none. An enum value stays; nothing sends it once the code is rolled back.

set local lock_timeout = '5s';

alter type public.push_kind add value if not exists 'broadcast_held';
