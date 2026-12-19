-- Screen share from the phone apps (docs/78 Part 3): the teacher shares her Android screen from
-- the staff app, and a student or guardian from the family app once the teacher allows it.
-- settings.classroom_phone_share_enabled hides «مشاركة الشاشة» in both phone apps while false; it
-- stays false until a staged lesson on two Android phones passes. Expand-only: one row, written
-- only when it does not exist, so an owner's value is never touched and the api copies still
-- running read the same default.
-- RLS: public.settings keeps its policies; no grant changes.
-- MANUAL ROLLBACK: delete from public.settings where key = 'classroom_phone_share_enabled'; (only
--   after the code that reads it is rolled back; the registry default false reads the same).

set local lock_timeout = '5s';

insert into public.settings (key, value) values ('classroom_phone_share_enabled', 'false'::jsonb)
on conflict (key) do nothing;
