-- The watch-together video in our LiveKit room (docs/78 Part 2): the teacher pastes a link and it
-- plays for everyone at the same second. settings.classroom_video_enabled hides the video entry
-- everywhere while false; it stays false until a staged lesson (test teacher and test student on
-- two phones and the web) passes. Expand-only: one row, written only when it does not exist, so
-- an owner's value is never touched and the api copies still running read the same default.
-- RLS: public.settings keeps its policies; no grant changes.
-- MANUAL ROLLBACK: delete from public.settings where key = 'classroom_video_enabled'; (only after
--   the code that reads it is rolled back; the registry default false reads the same).

set local lock_timeout = '5s';

insert into public.settings (key, value) values ('classroom_video_enabled', 'false'::jsonb)
on conflict (key) do nothing;
