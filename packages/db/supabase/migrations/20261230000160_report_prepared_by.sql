-- Who wrote the draft of a report when it was not the teacher; null = the teacher.
-- MANUAL ROLLBACK (after the code's): alter table public.lesson_reports drop column prepared_by.

set local lock_timeout = '5s';

alter table public.lesson_reports
  add column prepared_by uuid references public.profiles (id) on delete set null;
create index lesson_reports_prepared_by_idx on public.lesson_reports (prepared_by)
  where prepared_by is not null;
