-- module: hr
-- The office's cover list: its two reads and the answer «as usual» (docs/81-hr.md §5).
--
-- 1. leaves_with_open_lessons(time_off): one row per leave that still has open lessons, computed
--    and never stored. A lesson is in a leave when the two overlap at all; both are instants, so
--    no zone is needed here. Left out: lessons that started or are not open, lessons without a
--    student, and lessons answered «as usual» (an audit row kept_in_leave) since that leave was
--    entered. A lesson in two leaves is under the earlier. One row a leave: PostgREST's row limit
--    can never cut a list of lessons. With an id, only that leave, or no row when it has nothing
--    open.
-- 2. taught_teachers(students): the teachers each student has had a held lesson with.
-- 3. keep_lesson_in_leave(lesson, time_off, actor): the answer «as usual», one audit row. It locks
--    the lesson first, so of two people who decide it at once the second reads that it is closed.
--    Answers: kept, already (nothing written), not_in_leave, closed, started.
-- Called with the service role only. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback): drop the functions
--   leaves_with_open_lessons(uuid), taught_teachers(uuid[]) and
--   keep_lesson_in_leave(uuid, uuid, uuid).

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
       and l.starts_at > now()
       and l.starts_at < o.ends_at
       and l.ends_at > o.starts_at
       and l.status in ('scheduled', 'confirmed')
     where o.ends_at > now()
       and (p_time_off is null or o.teacher_id = (
             select asked.teacher_id from public.teacher_time_off asked
              where asked.id = p_time_off))
       and exists (select 1 from public.lesson_students ls where ls.lesson_id = l.id)
       and not exists (
             select 1 from public.audit_log a
              where a.entity = 'lessons' and a.entity_id = l.id
                and a.action = 'kept_in_leave' and a.at >= o.created_at)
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

create or replace function public.keep_lesson_in_leave(p_lesson uuid, p_time_off uuid, p_actor uuid)
  returns text
  language plpgsql set search_path = '' as $$
declare
  v_status public.lesson_status;
  v_starts_at timestamptz;
  v_entered_at timestamptz;
begin
  select l.status, l.starts_at, o.created_at into v_status, v_starts_at, v_entered_at
    from public.lessons l
    join public.teacher_time_off o
      on o.id = p_time_off
     and o.teacher_id = l.teacher_id
     and l.starts_at < o.ends_at
     and l.ends_at > o.starts_at
   where l.id = p_lesson
     for update of l;
  if not found then return 'not_in_leave'; end if;
  if v_status not in ('scheduled', 'confirmed') then return 'closed'; end if;
  if v_starts_at <= now() then return 'started'; end if;
  if exists (select 1 from public.audit_log a
              where a.entity = 'lessons' and a.entity_id = p_lesson
                and a.action = 'kept_in_leave' and a.at >= v_entered_at) then
    return 'already';
  end if;
  insert into public.audit_log (actor_id, entity, entity_id, action, after)
  values (p_actor, 'lessons', p_lesson, 'kept_in_leave',
          jsonb_build_object('time_off_id', p_time_off));
  return 'kept';
end $$;
revoke execute on function public.keep_lesson_in_leave(uuid, uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.keep_lesson_in_leave(uuid, uuid, uuid) to service_role;
