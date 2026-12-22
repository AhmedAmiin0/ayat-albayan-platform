-- «إنهاء الحلقة للجميع» only near the end of a lesson. One academy-wide value in public.settings
-- (registry: end_for_all_before_min, section classroom, default 10): POST /lessons/:id/end is
-- refused (403 end_not_open_yet) before ends_at minus this many minutes, for the teacher and the
-- admin alike, and the apps offer the button only from then. No table, column, policy or grant;
-- settings keeps its RLS (073).
-- Expand-only and idempotent: an existing row (an admin's choice) is never overwritten.
-- MANUAL ROLLBACK: delete from public.settings where key = 'end_for_all_before_min';
--   (the registry default, 10, then applies). Safe to re-run.

set local lock_timeout = '5s';

insert into public.settings (key, value) values ('end_for_all_before_min', '10'::jsonb)
on conflict (key) do nothing;
