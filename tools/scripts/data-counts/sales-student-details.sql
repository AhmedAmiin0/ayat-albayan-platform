-- Counts the rows the GET /sales/students/:id answer schema would refuse (docs/62 Decisions,
-- read-only).
-- count: sales_student_without_name_status_or_program
select count(*) from public.students
where name is null or status is null or program is null;

-- count: sales_student_active_rules_bad_duration
select count(*) from public.schedule_rules
where status = 'active' and (duration_min is null or duration_min < 0);

-- count: sales_student_subscriptions_negative_used
-- The balance view's lessons_used is lessons_used_before plus a non-negative count, so it is null
-- or negative exactly when lessons_used_before is; the view itself is not readable read-only.
select count(*) from public.subscriptions
where status <> 'cancelled' and (lessons_used_before is null or lessons_used_before < 0);

