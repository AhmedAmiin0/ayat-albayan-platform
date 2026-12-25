-- All lessons of a rule, for v_series_lessons: the two older indexes on rule_id leave out the moved
-- lessons (rescheduled_from_id), which keep their place in the series.
-- MANUAL ROLLBACK: drop index public.lessons_rule_idx.

set local lock_timeout = '5s';

create index lessons_rule_idx on public.lessons (rule_id);
