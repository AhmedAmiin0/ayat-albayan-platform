-- The ring from the lesson room (docs/76 §9.4): one push kind, from the lesson's teacher to the
-- student's family logins, or from the student to the teacher, inside the lesson's own time.
-- Keyed lesson_ring_call:ring:<ring id>:<profile> (rule 8), so a second ring is never swallowed.
-- The catalogue default is ON (bell + push); nothing is sent until
-- settings.lesson_ring_call_enabled is switched on.
-- Its own migration: a new enum value cannot be used in the transaction that adds it.
-- Idempotent (add value if not exists); expand-only: the previous API never writes it.
-- RLS / grants: unchanged (push_notifications keeps its policies; only the API's service role writes).
-- MANUAL ROLLBACK: none needed (Postgres cannot drop an enum value; unused, it is harmless).

set local lock_timeout = '5s';

alter type public.push_kind add value if not exists 'lesson_ring_call';
