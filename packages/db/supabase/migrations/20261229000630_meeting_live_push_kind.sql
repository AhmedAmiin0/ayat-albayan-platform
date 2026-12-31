-- meeting_live (docs/81 §4): the family app's push when a meeting the student is invited to starts:
-- the first staff member enters its room (LiveKit participant_joined), or the family is invited once
-- it runs. To the guardian's login and the student's own, keyed
-- meeting_live:<meeting>:<start or instant>:<profile> (rule 8). Its row is only that key: no bell
-- lists it. notification_rules stores overrides only; the catalogue default is on.
-- Its own migration: a new enum value cannot be used in the transaction that adds it.
-- Idempotent (add value if not exists); expand-only: the previous API never writes it.
-- RLS / grants: unchanged (push_notifications keeps its policies; only the service role writes).
-- MANUAL ROLLBACK (with the code rollback: the previous API lists these rows in the bell, and an
-- installed family app loses the whole page on a kind it does not know):
--   delete from public.push_notifications where kind = 'meeting_live';
-- The enum value stays (Postgres cannot drop one); unused, it is harmless.

set local lock_timeout = '5s';

alter type public.push_kind add value if not exists 'meeting_live';
