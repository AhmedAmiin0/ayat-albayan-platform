-- Update pushes (R-MOB-01, R-NOT-01): when an admin raises app_min_build_staff or
-- app_min_build_family, every phone of that app gets a push, so people update without opening the
-- app first. app_update_required goes to the staff app, family_app_update to the family app.
-- Keyed <side>:<min_build> per profile (rule 8). Their notification rules need no row:
-- notification_rules stores overrides only and the catalogue default is on.
-- Its own migration: a new enum value cannot be used in the transaction that adds it.
-- Idempotent (add value if not exists); expand-only: the previous API never writes them.
-- RLS / grants: unchanged (push_notifications keeps its policies; only the service role writes).
-- MANUAL ROLLBACK: none needed (Postgres cannot drop an enum value; unused, it is harmless).

set local lock_timeout = '5s';

alter type public.push_kind add value if not exists 'app_update_required';
alter type public.push_kind add value if not exists 'family_app_update';
