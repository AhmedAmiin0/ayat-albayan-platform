-- module: hr
-- Who a teacher's students are while the leave lessons part is on (docs/83-hr.md §5.10).
--
-- 1. hr_leave_lessons_on(): the part's own switch in settings; no row = off.
-- 2. teacher_student_ids(teacher): the students assigned to the teacher, and those in a lesson of
--    the last 90 days or later that is counted on the package (so not a group's). While the part
--    is on, a lesson that was moved away or cancelled gives nobody a student, and a stand-in
--    lesson does only until three days after it, and not once the family cancelled it (excused).
--    So a stand-in reads the student from the day the lesson is set. A teacher's own excused
--    lesson keeps the student, as before.
-- 3. teacher_thread_phones(teacher): as before; while the part is on, a student who is the
--    teacher's only by stand-in lessons brings no phone of the family, also when the teacher has
--    the child in a group as well.
-- While the part is off both answer exactly as before: the added condition is true for every row.
-- The switch is read once for the whole query. A further condition on a lesson goes in as
-- one line of its own beside the others. Called with the service role only. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback): run again the body of teacher_student_ids of
--   20261229000820 (with create or replace) and the body of teacher_thread_phones of
--   20261015000441, then drop the function hr_leave_lessons_on().

set local lock_timeout = '5s';

create or replace function public.hr_leave_lessons_on() returns boolean
  language sql stable security definer set search_path = '' as $$
  select coalesce((select s.value = 'true'::jsonb from public.settings s
                    where s.key = 'hr_leave_lessons_enabled'), false);
$$;
revoke execute on function public.hr_leave_lessons_on() from public, anon, authenticated;
grant execute on function public.hr_leave_lessons_on() to service_role;

create or replace function public.teacher_student_ids(p_teacher_id uuid)
  returns setof uuid
  language sql stable security definer set search_path = '' as $$
  select s.id from public.students s where s.teacher_id = p_teacher_id
  union
  select ls.student_id from public.lessons l
    join public.lesson_students ls on ls.lesson_id = l.id
    left join public.schedule_rules r on r.id = l.rule_id
   where l.teacher_id = p_teacher_id and l.starts_at >= now() - interval '90 days'
     and coalesce(r.counted_on, 'package') = 'package'
     and (not (select public.hr_leave_lessons_on())
          or (l.status not in ('cancelled_by_teacher', 'cancelled_by_admin', 'rescheduled')
              and (l.stand_in_for is null
                   or (l.status <> 'excused' and l.ends_at >= now() - interval '3 days'))))
$$;
revoke execute on function public.teacher_student_ids(uuid) from public, anon, authenticated;
grant execute on function public.teacher_student_ids(uuid) to service_role;

create or replace function public.teacher_thread_phones(p_teacher_id uuid)
  returns table (phone_e164 text)
  language sql stable security definer set search_path = '' as $$
  select g.phone_e164::text from public.students s
    join public.guardians g on g.id = s.guardian_id
   where s.id in (select public.teacher_student_ids(p_teacher_id))
     and s.status not in ('new', 'trial', 'pending_subscription')
     and (not (select public.hr_leave_lessons_on())
          or s.teacher_id = p_teacher_id
          or s.id in (
               select ls.student_id from public.lessons l
                 join public.lesson_students ls on ls.lesson_id = l.id
                 left join public.schedule_rules r on r.id = l.rule_id
                where l.teacher_id = p_teacher_id and l.starts_at >= now() - interval '90 days'
                  and l.status not in ('cancelled_by_teacher', 'cancelled_by_admin', 'rescheduled')
                  and coalesce(r.counted_on, 'package') = 'package'
                  and l.stand_in_for is null))
  union
  select t.phone_e164::text from public.teachers t
   where t.id = p_teacher_id and t.phone_e164 is not null
$$;
revoke execute on function public.teacher_thread_phones(uuid) from public, anon, authenticated;
grant execute on function public.teacher_thread_phones(uuid) to service_role;
