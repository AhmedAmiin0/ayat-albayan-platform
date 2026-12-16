-- docs/73: a family portal guardian joins a lesson room watch-only as JoinRole 'guardian' (no data
-- publishing in the token), so the participant row that a removal looks up must accept that role.
-- Expand-only: the check grows by one value, added not valid and validated apart. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback, once no 'guardian' row is left): restore the check of
-- 20261001000188 (teacher, admin, assistant, sales, guest).

set local lock_timeout = '5s';

alter table public.classroom_participants
  drop constraint if exists classroom_participants_role_check;
alter table public.classroom_participants add constraint classroom_participants_role_check
  check (role in ('teacher', 'admin', 'assistant', 'sales', 'guest', 'guardian')) not valid;
alter table public.classroom_participants validate constraint classroom_participants_role_check;
