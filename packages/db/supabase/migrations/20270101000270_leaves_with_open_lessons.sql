-- module: hr
-- The office's cover list: its two reads and the answer «as usual» (docs/83-hr.md §5).
--
-- 1. leaves_with_open_lessons(time_off): one row per leave that still has open lessons, computed
--    and never stored. A lesson is in a leave when the two overlap at all; both are instants, so
--    no zone is needed here. A lesson that began or ended stays on the list until it is answered
--    or closed, for 90 days (LEAVE_ANSWER_MAX_AGE_MS), as the office's own work list does. Left out: lessons that are not open, lessons without a student,
--    lessons answered «as usual», and lessons with a sent report: one of two families, or of a
--    group, stays open until every child has one, and nobody can cancel or move it any more. A lesson in two leaves is under the earlier. One row a leave:
--    PostgREST's row limit can never cut a list of lessons. With an id, only that leave, or no
--    row when it has nothing open.
--    starts_at is indexed with the teacher and ends_at is not, and no lesson runs longer than a
--    day: the bound of 91 days on the start changes no answer.
-- 2. taught_teachers(students): the teachers each student has had a held lesson with.
-- 3. keep_lesson_in_leave(lesson, time_off, actor, expected_starts_at): the answer «as usual», one
--    audit row. It locks the lesson first, so of two people who decide it at once the second reads
--    that it is closed. A lesson that began or ended is answered too: the job then settles it.
--    expected_starts_at is the hour the sender saw. It is compared with the locked lesson, because
--    an answer given for one hour must never be written for another. Without it (an older app)
--    nothing is compared.
--    Answers: kept, already, not_in_leave, closed, moved; only kept writes.
--
-- When an answer counts, in 1, in 3 and in lessons_undecided_in_leave: it was given after the leave
-- was entered, the lesson still has the start it was given for, and the part of the lesson that is
-- inside the leave lies within the days it was given for. So a moved lesson, or a leave that grew
-- over more of it, is asked again; a leave made shorter, or changed where the lesson is not, is
-- not. Such a row keeps the start and the days in its own keys of `after`.
-- Called with the service role only. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback): drop the functions
--   leaves_with_open_lessons(uuid), taught_teachers(uuid[]) and
--   keep_lesson_in_leave(uuid, uuid, uuid, timestamptz).

set local lock_timeout = '5s';

create or replace function public.leaves_with_open_lessons(p_time_off uuid default null)
  returns table (time_off_id uuid, teacher_id uuid, starts_at timestamptz, ends_at timestamptz,
                 lesson_ids uuid[], next_at timestamptz)
  language sql stable set search_path = '' as $$
  with open_lessons as (
    select distinct on (l.id) l.id, l.starts_at, o.id as leave_id
      from public.teacher_time_off o
      join public.lessons l
        on l.teacher_id = o.teacher_id
       and l.starts_at < o.ends_at
       and l.ends_at > o.starts_at
       and l.ends_at >= now() - interval '90 days'
       and l.starts_at >= now() - interval '91 days'
       and l.status in ('scheduled', 'confirmed')
     where o.ends_at >= now() - interval '90 days'
       and (p_time_off is null or o.teacher_id = (
             select asked.teacher_id from public.teacher_time_off asked
              where asked.id = p_time_off))
       and exists (select 1 from public.lesson_students ls where ls.lesson_id = l.id)
       and not exists (select 1 from public.lesson_reports sent
                       where sent.lesson_id = l.id and sent.status = 'submitted')
       and not exists (
             select 1 from public.audit_log a
              where a.entity = 'lessons' and a.entity_id = l.id
                and a.action = 'kept_in_leave' and a.at >= o.created_at
                and (a.after ->> 'lesson_starts_at')::timestamptz = l.starts_at
                and (a.after ->> 'leave_starts_at')::timestamptz
                    <= greatest(o.starts_at, l.starts_at)
                and (a.after ->> 'leave_ends_at')::timestamptz >= least(o.ends_at, l.ends_at))
     order by l.id, o.starts_at, o.id
  )
  select o.id, o.teacher_id, o.starts_at, o.ends_at,
         array_agg(x.id order by x.starts_at, x.id), min(x.starts_at)
    from open_lessons x
    join public.teacher_time_off o on o.id = x.leave_id
   where p_time_off is null or o.id = p_time_off
   group by o.id
   order by min(x.starts_at), o.id;
$$;
revoke execute on function public.leaves_with_open_lessons(uuid) from public, anon, authenticated;
grant execute on function public.leaves_with_open_lessons(uuid) to service_role;

create or replace function public.taught_teachers(p_students uuid[])
  returns table (student_id uuid, teacher_ids uuid[])
  language sql stable set search_path = '' as $$
  select ls.student_id, array_agg(distinct l.teacher_id)
    from public.lesson_students ls
    join public.lessons l on l.id = ls.lesson_id
   where ls.student_id = any (p_students) and l.status in ('completed', 'late')
   group by ls.student_id;
$$;
revoke execute on function public.taught_teachers(uuid[]) from public, anon, authenticated;
grant execute on function public.taught_teachers(uuid[]) to service_role;

create or replace function public.keep_lesson_in_leave(
  p_lesson uuid, p_time_off uuid, p_actor uuid, p_expected_starts_at timestamptz default null)
  returns text
  language plpgsql set search_path = '' as $$
declare
  l public.lessons;
  o public.teacher_time_off;
begin
  select x.* into l from public.lessons x where x.id = p_lesson for update;
  select x.* into o from public.teacher_time_off x
   where x.id = p_time_off
     and x.teacher_id = l.teacher_id
     and l.starts_at < x.ends_at
     and l.ends_at > x.starts_at;
  if not found then return 'not_in_leave'; end if;
  if l.status not in ('scheduled', 'confirmed')
     or exists (select 1 from public.lesson_reports sent
                 where sent.lesson_id = l.id and sent.status = 'submitted') then
    return 'closed';
  end if;
  if l.starts_at <> p_expected_starts_at then return 'moved'; end if;
  if exists (select 1 from public.audit_log a
              where a.entity = 'lessons' and a.entity_id = l.id
                and a.action = 'kept_in_leave' and a.at >= o.created_at
                and (a.after ->> 'lesson_starts_at')::timestamptz = l.starts_at
                and (a.after ->> 'leave_starts_at')::timestamptz
                    <= greatest(o.starts_at, l.starts_at)
                and (a.after ->> 'leave_ends_at')::timestamptz >= least(o.ends_at, l.ends_at)) then
    return 'already';
  end if;
  insert into public.audit_log (actor_id, entity, entity_id, action, after)
  values (p_actor, 'lessons', l.id, 'kept_in_leave',
          jsonb_build_object('time_off_id', o.id, 'lesson_starts_at', l.starts_at,
                             'leave_starts_at', o.starts_at, 'leave_ends_at', o.ends_at));
  return 'kept';
end $$;
revoke execute on function public.keep_lesson_in_leave(uuid, uuid, uuid, timestamptz)
  from public, anon, authenticated;
grant execute on function public.keep_lesson_in_leave(uuid, uuid, uuid, timestamptz)
  to service_role;
