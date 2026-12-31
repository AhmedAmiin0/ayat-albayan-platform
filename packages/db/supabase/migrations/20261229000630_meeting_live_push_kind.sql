-- meeting_live (docs/81 §4): the family app's push when a meeting the student is invited to starts:
-- the first staff member enters its room (LiveKit participant_joined), or the family is invited once
-- it runs. To the guardian's login and the student's own, keyed
-- meeting_live:<meeting>:<start or instant>:<profile> (rule 8). Its row is only that key: no bell
-- lists it. notification_rules stores overrides only; the catalogue default is on.
-- Its own migration: a new enum value cannot be used in the transaction that adds it.
-- Idempotent (add value if not exists); expand-only: the previous API never writes it.
-- RLS / grants: unchanged (push_notifications keeps its policies; only the service role writes).
-- MANUAL ROLLBACK: none needed (Postgres cannot drop an enum value; unused, it is harmless).

set local lock_timeout = '5s';

alter type public.push_kind add value if not exists 'meeting_live';
