-- Ring to join (docs/79 §5): two push kinds. lesson_call rings the callee's phones (data-only to
-- a phone with the call screen, a visible push elsewhere) and lesson_call_missed is the callee's
-- notice when nobody answered. Keyed lesson_call:ring:<id>:<profile> and
-- lesson_call_missed:ring:<id>:<profile> (rule 8). Nothing is sent until
-- settings.lesson_call_enabled is switched on.
-- Its own migration: a new enum value cannot be used in the transaction that adds it.
-- Idempotent (add value if not exists); expand-only: the previous API never writes them.
-- RLS / grants: unchanged (push_notifications keeps its policies; only the service role writes).
-- MANUAL ROLLBACK: none needed (Postgres cannot drop an enum value; unused, it is harmless).

set local lock_timeout = '5s';

alter type public.push_kind add value if not exists 'lesson_call';
alter type public.push_kind add value if not exists 'lesson_call_missed';
