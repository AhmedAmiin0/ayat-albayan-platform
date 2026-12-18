-- The attendance ask and short ring before a lesson (docs/76 §5, §6): two push kinds, to the
-- lesson's teacher and its family logins. Keyed lesson_attend_ask:lesson:<id>:<profile> and
-- lesson_attend_ring:lesson:<id>:<n>:<profile> (rule 8). The catalogue default is ON (bell + push);
-- the job sends nothing until settings.lesson_attend_ring_enabled is switched on.
-- Its own migration: a new enum value cannot be used in the transaction that adds it.
-- Idempotent (add value if not exists); expand-only: the previous API never writes them.
-- RLS / grants: unchanged (push_notifications keeps its policies; only the API's service role writes).
-- MANUAL ROLLBACK: none needed (Postgres cannot drop an enum value; unused, it is harmless).

set local lock_timeout = '5s';

alter type public.push_kind add value if not exists 'lesson_attend_ask';
alter type public.push_kind add value if not exists 'lesson_attend_ring';
