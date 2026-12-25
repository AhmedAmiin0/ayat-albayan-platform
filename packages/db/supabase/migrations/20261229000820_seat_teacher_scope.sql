-- Teaching a child in a group gives no door to the child's private file. The three functions that
-- say whose student a child is count a lesson only when it is counted on the package (no rule =
-- yes); the assigned teacher, a substitute and a trial's teacher keep what they have.
--   teacher_student_ids (20261001000165): old chats with their numbers, report history.
--   channel_teacher_ids (20261028000800), teacher_channel_student_ids (20261029000971): the
--     channel between the family and the private teacher; only an open channel, as before.
-- With no seat rule in the database each gives the rows it gave before.
-- SQL test: e2e/tests/teaching/seat-lessons/seat-teacher-scope.sql.spec.ts
-- MANUAL ROLLBACK, before the one of 800 and only while no seat rule has a lesson: re-run
--   the three definitions from the files named above, teacher_student_ids as «create or replace».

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
$$;
revoke execute on function public.teacher_student_ids(uuid) from public, anon, authenticated;
grant execute on function public.teacher_student_ids(uuid) to service_role;

create or replace function public.channel_teacher_ids(p_student_id uuid) returns setof uuid
  language sql stable security definer set search_path = '' as $$
  select s.teacher_id from public.students s where s.id = p_student_id and s.teacher_id is not null
  union
  select l.teacher_id from public.lessons l
    join public.lesson_students ls on ls.lesson_id = l.id
    left join public.schedule_rules r on r.id = l.rule_id
   where ls.student_id = p_student_id and l.status in ('scheduled', 'confirmed') and l.ends_at >= now()
     and l.starts_at < now() + interval '1 day' and l.teacher_id is not null
     and coalesce(r.counted_on, 'package') = 'package'
$$;
revoke execute on function public.channel_teacher_ids(uuid) from public, anon, authenticated;
grant execute on function public.channel_teacher_ids(uuid) to service_role;

create or replace function public.teacher_channel_student_ids(p_teacher_id uuid) returns setof uuid
  language sql stable security definer set search_path = '' as $$
  select x.id from (
    select s.id from public.students s where s.teacher_id = p_teacher_id
    union
    select ls.student_id from public.lessons l
      join public.lesson_students ls on ls.lesson_id = l.id
      left join public.schedule_rules r on r.id = l.rule_id
     where l.teacher_id = p_teacher_id and l.status in ('scheduled', 'confirmed') and l.ends_at >= now()
       and l.starts_at < now() + interval '1 day'
       and coalesce(r.counted_on, 'package') = 'package'
  ) x
  where public.channel_is_open(x.id)
$$;
revoke execute on function public.teacher_channel_student_ids(uuid) from public, anon, authenticated;
grant execute on function public.teacher_channel_student_ids(uuid) to service_role;
