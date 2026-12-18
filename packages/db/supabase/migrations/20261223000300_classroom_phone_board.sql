-- The whiteboard on the phone apps (docs/78 Part 4). One academy-wide switch in public.settings
-- (registry: classroom_phone_board_enabled, section classroom, public, default false). false =
-- today: the phones show the board as the web's board video. true = the staff and family phone
-- apps draw the board themselves over the LiveKit data topic `board` and may write on it. The
-- board is never saved: no table, column, policy or grant; settings keeps its RLS (073).
-- Expand-only and idempotent: an existing row (an admin's choice) is never overwritten.
-- MANUAL ROLLBACK: delete from public.settings where key = 'classroom_phone_board_enabled';
--   (the registry default, false, then applies). Safe to re-run.

set local lock_timeout = '5s';

insert into public.settings (key, value) values ('classroom_phone_board_enabled', 'false'::jsonb)
on conflict (key) do nothing;
