-- module: hr
-- Two questions about one lesson of a leave (docs/81-hr.md §5.7, §5.8), asked by the API only while
-- the leave lessons part is on.
--
-- 1. lessons_undecided_in_leave(lessons): of these, the ones still open inside a leave of their
--    teacher that nobody answered «as usual», by the words of leaves_with_open_lessons (what is
--    in a leave, for whom a lesson is, when an answer counts). The job that settles ended lessons
--    leaves them alone; it looks no further back than that list, so there is no bound here.
-- 2. lesson_at_same_hour(lesson): the lesson that took the place of a moved one at the same hour,
--    also after a second stand-in or a lesson given back; null when it was not moved, or when the
--    hour changed. A link sent before the change opens that lesson. The walk goes by the index
--    lessons_rescheduled_from_idx and stops after 20 steps.
-- Called with the service role only. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback): drop the functions
--   lessons_undecided_in_leave(uuid[]) and lesson_at_same_hour(uuid).

set local lock_timeout = '5s';

create or replace function public.lessons_undecided_in_leave(p_lessons uuid[])
  returns setof uuid
  language sql stable set search_path = '' as $$
  select l.id from public.lessons l
   where l.id = any (p_lessons)
     and l.status in ('scheduled', 'confirmed')
     and exists (select 1 from public.lesson_students ls where ls.lesson_id = l.id)
     and exists (
           select 1 from public.teacher_time_off o
            where o.teacher_id = l.teacher_id
              and l.starts_at < o.ends_at
              and l.ends_at > o.starts_at
              and not exists (
                    select 1 from public.audit_log a
                     where a.entity = 'lessons' and a.entity_id = l.id
                       and a.action = 'kept_in_leave' and a.at >= o.created_at
                       and (a.after ->> 'lesson_starts_at')::timestamptz = l.starts_at
                       and (a.after ->> 'leave_starts_at')::timestamptz
                           <= greatest(o.starts_at, l.starts_at)
                       and (a.after ->> 'leave_ends_at')::timestamptz
                           >= least(o.ends_at, l.ends_at)));
$$;
revoke execute on function public.lessons_undecided_in_leave(uuid[])
  from public, anon, authenticated;
grant execute on function public.lessons_undecided_in_leave(uuid[]) to service_role;

create or replace function public.lesson_at_same_hour(p_lesson uuid)
  returns uuid
  language sql stable set search_path = '' as $$
  with recursive chain as (
    select l.id, l.status, l.starts_at, 0 as step from public.lessons l where l.id = p_lesson
    union all
    select l.id, l.status, l.starts_at, c.step + 1
      from chain c
      join public.lessons l on l.rescheduled_from_id = c.id and l.starts_at = c.starts_at
     where c.status = 'rescheduled' and c.step < 20
  )
  select c.id from chain c
   where c.step > 0 and c.status <> 'rescheduled'
   order by c.step, c.id
   limit 1;
$$;
revoke execute on function public.lesson_at_same_hour(uuid) from public, anon, authenticated;
grant execute on function public.lesson_at_same_hour(uuid) to service_role;
