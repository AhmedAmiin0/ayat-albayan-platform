-- A lesson counted on a seat never touches the child's private package. Three definitions take one
-- condition each, «counted on package» (no rule = yes); every other line is the older text.
--   lesson_students_instant_not_chargeable (20261001000192): such a lesson is never chargeable,
--     whichever writer sets it, so v_package_lessons and v_subscription_balance need no change.
--   v_lesson_sequence (20261001000071): the private lesson number skips it.
--   course_pause_window (20261028000956): a paused private course leaves it alone: the seat is paid
--     apart, and a group with one child left must not be cancelled.
-- With no seat rule in the database each gives the rows it gave before. Both are read by the service
-- role: to somebody who may not see the rule, a group lesson looks like one without a rule.
-- SQL test: e2e/tests/teaching/seat-lessons/seat-off-package.sql.spec.ts
-- MANUAL ROLLBACK, before the one of 800 and only while no seat rule has a lesson: re-run
--   the three definitions from the files named above, the view as «create or replace».

set local lock_timeout = '5s';

create or replace function public.lesson_students_instant_not_chargeable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.chargeable and exists (
    select 1 from public.lessons l
      left join public.schedule_rules r on r.id = l.rule_id
     where l.id = new.lesson_id
       and (l.instant or coalesce(r.counted_on, 'package') <> 'package')
  ) then
    new.chargeable := false;
  end if;
  return new;
end;
$$;

create or replace view public.v_lesson_sequence with (security_invoker = true) as
  select ls.lesson_id, ls.student_id, l.starts_at,
         row_number() over (partition by ls.student_id order by l.starts_at, l.id) as seq
  from public.lesson_students ls
  join public.lessons l on l.id = ls.lesson_id
  left join public.schedule_rules r on r.id = l.rule_id
  where l.status = 'completed' and coalesce(r.counted_on, 'package') = 'package';

create or replace function public.course_pause_window(p_pause uuid) returns jsonb
  language plpgsql set search_path = '' as $$
declare
  cp public.course_pauses;
  v_cancel uuid[];
  v_leave uuid[];
begin
  select * into cp from public.course_pauses where id = p_pause;
  with target as (
    select l.id, ls.chargeable, (select count(*) from public.lesson_students o where o.lesson_id = l.id) as n
    from public.lessons l
    join public.lesson_students ls on ls.lesson_id = l.id and ls.student_id = cp.student_id
    left join public.schedule_rules r on r.id = l.rule_id
    where l.status in ('scheduled', 'confirmed') and l.starts_at > now()
      and coalesce(r.counted_on, 'package') = 'package'
      and l.starts_at >= (cp.from_date::timestamp at time zone 'Asia/Riyadh')
      and (cp.until_date is null or l.starts_at < ((cp.until_date + 1)::timestamp at time zone 'Asia/Riyadh'))
  ), ins as (
    insert into public.course_pause_lessons (pause_id, lesson_id, kind, chargeable_before)
    select p_pause, t.id, case when t.n = 1 then 'cancelled' else 'left' end, t.chargeable from target t
    on conflict (pause_id, lesson_id) do update set kind = excluded.kind, chargeable_before = excluded.chargeable_before
    returning lesson_id, kind
  )
  select coalesce(array_agg(lesson_id) filter (where kind = 'cancelled'), '{}'),
         coalesce(array_agg(lesson_id) filter (where kind = 'left'), '{}')
    into v_cancel, v_leave from ins;
  update public.lessons l set status = 'cancelled_by_admin', cancel_reason = 'إيقاف مؤقت'
   where l.id = any(v_cancel) and l.status in ('scheduled', 'confirmed');
  update public.lesson_students set chargeable = false where lesson_id = any(v_cancel) and student_id = cp.student_id;
  delete from public.lesson_students where lesson_id = any(v_leave) and student_id = cp.student_id;
  delete from public.messages m
   where m.direction = 'outbound' and m.status = 'queued' and m.lesson_id = any(v_cancel || v_leave)
     and m.guardian_id = (select st.guardian_id from public.students st where st.id = cp.student_id);
  return jsonb_build_object('cancelled', to_jsonb(v_cancel), 'left', to_jsonb(v_leave));
end $$;

revoke execute on function public.course_pause_window(uuid) from public, anon, authenticated;
grant execute on function public.course_pause_window(uuid) to service_role;
