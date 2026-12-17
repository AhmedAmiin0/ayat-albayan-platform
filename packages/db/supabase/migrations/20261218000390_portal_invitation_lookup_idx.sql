-- The family meeting join (docs/72 Part 7 item 8) looks a student's invitation up by
-- (meeting_id, student_id); no index covered it. Partial: only student invitees carry a student_id.
-- Idempotent and expand-only.
--
-- MANUAL ROLLBACK: drop index if exists public.meeting_invitees_student_idx;

set local lock_timeout = '5s';

create index if not exists meeting_invitees_student_idx
  on public.meeting_invitees (meeting_id, student_id) where student_id is not null;
