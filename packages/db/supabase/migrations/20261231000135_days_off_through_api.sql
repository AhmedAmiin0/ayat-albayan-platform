-- module: hr
-- Days off are read and written through the API, which looks at the lessons they touch before it
-- saves them (docs/81-hr.md §3). The API uses the service role, so the clients' roles need no grant
-- here; the policies stay. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback): grant all on public.teacher_time_off to anon,
--   authenticated.

set local lock_timeout = '5s';

revoke all on public.teacher_time_off from anon, authenticated;
