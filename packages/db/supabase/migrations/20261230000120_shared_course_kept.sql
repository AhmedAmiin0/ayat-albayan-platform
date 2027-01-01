-- A course never takes the lessons another family shares with it (R-SCH-14). Since a student can be
-- put on a booked lesson, a rule with a package can hold a second student, and a lesson can hold one
-- its rule does not. Stopping, changing or cancelling either student's course is refused then
-- (course_unattributed), as it already is for a group booked together: the office takes one of the
-- two off the lessons first.
--   course_rules_of (20261030000991): a rule linked to the package is clean only without others.
--   course_stop_plan (20261030000991): unattributed too while the student has a place on another
--     student's weekly lessons.
--   change_course (20261229000400): refused when a lesson it would move has another student.
--   cancel_unused_package (20261229000400): the same for the open lessons it would cancel.
-- Every other line of the four is the same text, search_path and grants. Changes no rows; while no
-- rule with a package has a second student each answers what it did before.
-- SQL test: e2e/tests/teaching/lesson-students/shared-course.sql.spec.ts
-- MANUAL ROLLBACK: re-run the four functions from the files named above.

set local lock_timeout = '5s';

create or replace function public.course_rules_of(p_subscription uuid)
  returns table (rule_id uuid, linked boolean, clean boolean, from_on date, until_on date)
  language sql stable set search_path = '' as $$
  with s as (
    select s.id, s.student_id, s.starts_on, s.created_at from public.subscriptions s where s.id = p_subscription
  ), nxt as (
    select (select min(o.starts_on) from public.subscriptions o
             where o.student_id = s.student_id and o.id <> s.id
               and (o.status <> 'cancelled' or o.cancel_kind = 'stopped')
               and (o.starts_on, o.created_at, o.id) > (s.starts_on, s.created_at, s.id)) as starts_on
    from s
  )
  select r.id, true,
         not exists (select 1 from public.schedule_rule_students o
                      where o.rule_id = r.id and o.student_id <> s.student_id),
         null::date, null::date
    from public.schedule_rules r, s where r.subscription_id = s.id
  union all
  select r.id, false,
         (select count(*) from public.schedule_rule_students o where o.rule_id = r.id) = 1
           and (nxt.starts_on is null or (r.ends_on is not null and r.ends_on < nxt.starts_on)),
         s.starts_on, nxt.starts_on
    from s cross join nxt
    join public.schedule_rule_students rs on rs.student_id = s.student_id
    join public.schedule_rules r on r.id = rs.rule_id
   where r.subscription_id is null
     and r.package is distinct from 'trial'
     and (nxt.starts_on is null or r.starts_on < nxt.starts_on)
     and (r.ends_on is null or r.ends_on >= s.starts_on)
$$;
revoke execute on function public.course_rules_of(uuid) from public, anon, authenticated;
grant execute on function public.course_rules_of(uuid) to service_role;

create or replace function public.course_stop_plan(p_subscription uuid, p_at timestamptz) returns jsonb
  language sql stable set search_path = '' as $$
  with s as (select s.id, s.student_id from public.subscriptions s where s.id = p_subscription),
  c as (select * from public.course_rules_of(p_subscription)),
  running as (
    select r.id, c.clean from c join public.schedule_rules r on r.id = c.rule_id
     where r.status in ('active', 'paused') and (r.ends_on is null or r.ends_on >= (p_at at time zone r.tz)::date)
  ), open as (
    select l.id, l.status,
           c.clean and not exists (select 1 from public.lesson_students o
                                    where o.lesson_id = l.id and o.student_id <> s.student_id) as clean
      from c cross join s
      join public.lessons l on l.rule_id = c.rule_id
      join public.lesson_students ls on ls.lesson_id = l.id and ls.student_id = s.student_id
     where l.status in ('scheduled', 'confirmed') and l.starts_at >= p_at
       and (c.from_on is null or l.local_date >= c.from_on)
       and (c.until_on is null or l.local_date < c.until_on)
  ), guest as (
    -- The student's place on another student's weekly lessons: this course does not hold them.
    select l.id
      from s
      join public.lesson_students ls on ls.student_id = s.student_id
      join public.lessons l on l.id = ls.lesson_id
      join public.schedule_rules r on r.id = l.rule_id
      left join public.subscriptions o on o.id = r.subscription_id
     where l.status in ('scheduled', 'confirmed') and l.starts_at >= p_at
       and r.counted_on = 'package' and r.package is distinct from 'trial'
       and case when o.id is null
             then not exists (select 1 from public.schedule_rule_students rs
                               where rs.rule_id = r.id and rs.student_id = s.student_id)
             else o.student_id <> s.student_id end
       and exists (select 1 from public.lesson_students x
                    where x.lesson_id = l.id and x.student_id <> s.student_id)
  )
  select jsonb_build_object(
    'rule_ids', coalesce((select jsonb_agg(id order by id) from running), '[]'::jsonb),
    'lessons', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'status', status) order by id) from open),
                        '[]'::jsonb),
    'unattributed', exists (select 1 from running where not clean) or exists (select 1 from open where not clean)
      or exists (select 1 from guest))
$$;
revoke execute on function public.course_stop_plan(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.course_stop_plan(uuid, timestamptz) to service_role;

create or replace function public.change_course(p jsonb) returns jsonb
  language plpgsql set search_path = '' as $$
declare
  v_request uuid := (p ->> 'client_request_id')::uuid;
  v_sub uuid := (p ->> 'subscription_id')::uuid;
  v_actor jsonb := p -> 'actor';
  v_starts date := (p ->> 'starts_on')::date;
  v_course uuid[];
  v_ends date;
  v_first uuid;
  v_end jsonb;
  v_rule jsonb;
begin
  if v_request is null or v_sub is null or v_starts is null then
    raise exception 'change_course needs client_request_id, subscription_id and starts_on' using errcode = '22023';
  end if;
  perform public.lock_courses(array[v_sub]);
  select id into v_first from public.schedule_rules where client_request_id = v_request;
  if v_first is not null then
    return public.course_change_result(v_first);
  end if;
  if jsonb_array_length(coalesce(p -> 'new_rules', '[]'::jsonb)) = 0
     or jsonb_typeof(p -> 'audit') is distinct from 'object' then
    raise exception 'change_course needs new_rules and audit' using errcode = '22023';
  end if;
  if exists (select 1 from public.course_rules_of(v_sub) c join public.schedule_rules r on r.id = c.rule_id
              where not c.clean and r.status = 'active' and (r.ends_on is null or r.ends_on >= v_starts)) then
    raise exception 'course_unattributed' using errcode = 'P0001';
  end if;
  select coalesce(array_agg(c.rule_id), '{}') into v_course from public.course_rules_of(v_sub) c;
  if exists (select 1 from public.schedule_rules r
              where r.id = any(v_course) and r.status = 'active'
                and (r.ends_on is null or r.ends_on >= v_starts)
                and not exists (select 1 from jsonb_array_elements(coalesce(p -> 'end_rules', '[]'::jsonb)) e
                                 where (e ->> 'id')::uuid = r.id))
     or exists (select 1 from jsonb_array_elements(coalesce(p -> 'end_rules', '[]'::jsonb)) e
                  join public.schedule_rules r on r.id = (e ->> 'id')::uuid
                 where r.id = any(v_course) and r.status <> 'active') then
    raise exception 'course_changed' using errcode = 'P0001';
  end if;
  -- Another student has a place on a lesson this change would move.
  if exists (
    select 1
      from (select m from jsonb_array_elements(coalesce(p -> 'changes', '[]'::jsonb)) m
            union all
            select m from jsonb_array_elements(coalesce(p -> 'end_rules', '[]'::jsonb)) e
              cross join lateral jsonb_array_elements(coalesce(e -> 'changes', '[]'::jsonb)) m) c
      join public.lesson_students ls on ls.lesson_id = (c.m ->> 'id')::uuid
     where ls.student_id <> (select s.student_id from public.subscriptions s where s.id = v_sub)
  ) then
    raise exception 'course_unattributed' using errcode = 'P0001';
  end if;

  -- The package's start moves back to the new first lesson (migration 20261219000700).
  if jsonb_typeof(p -> 'starts_back') = 'object' then
    if (p #>> '{starts_back,subscription_id}')::uuid is distinct from v_sub then
      raise exception 'starts_back is another package' using errcode = '22023';
    end if;
    perform public.move_course_start(p -> 'starts_back'
      || jsonb_build_object('cause', 'course_change', 'client_request_id', v_request),
      (p ->> 'actor')::uuid);
  end if;

  for v_end in select * from jsonb_array_elements(coalesce(p -> 'end_rules', '[]'::jsonb)) loop
    -- least() skips a null ends_on (an open-ended rule takes the requested day).
    select least(r.ends_on, (v_end ->> 'ends_on')::date) into v_ends
      from public.schedule_rules r
     where r.id = (v_end ->> 'id')::uuid and r.id = any(v_course);
    if not found then
      raise exception 'course_mismatch' using errcode = 'P0001';
    end if;
    perform public.apply_lesson_changes(jsonb_build_object(
      'actor', v_actor,
      'end_rule', jsonb_build_object('id', v_end -> 'id', 'ends_on', v_ends),
      'changes', coalesce(v_end -> 'changes', '[]'::jsonb)));
  end loop;
  if jsonb_array_length(coalesce(p -> 'changes', '[]'::jsonb)) > 0 then
    if exists (select 1 from jsonb_array_elements(p -> 'changes') c
                where not exists (select 1 from public.lessons l
                                   where l.id = (c ->> 'id')::uuid and l.rule_id = any(v_course))) then
      raise exception 'course_mismatch' using errcode = 'P0001';
    end if;
    perform public.apply_lesson_changes(jsonb_build_object('actor', v_actor, 'changes', p -> 'changes'));
  end if;

  for v_rule in select * from jsonb_array_elements(p -> 'new_rules') loop
    if (v_rule ->> 'subscription_id')::uuid is distinct from v_sub then
      raise exception 'course_mismatch' using errcode = 'P0001';
    end if;
    perform public.apply_lesson_changes(jsonb_build_object(
      'actor', v_actor,
      'new_rule', v_rule - 'lessons',
      'lessons', coalesce(v_rule -> 'lessons', '[]'::jsonb)));
    if v_first is null then
      v_first := (v_rule ->> 'id')::uuid;
      update public.schedule_rules set client_request_id = v_request where id = v_first;
    end if;
  end loop;

  perform public.apply_lesson_changes(jsonb_build_object(
    'actor', v_actor,
    'messages', coalesce(p -> 'messages', '[]'::jsonb),
    'audit', p -> 'audit'));
  return public.course_change_result(v_first);
end $$;
revoke execute on function public.change_course(jsonb) from public, anon, authenticated;
grant execute on function public.change_course(jsonb) to service_role;

create or replace function public.cancel_unused_package(p jsonb) returns jsonb
  language plpgsql set search_path = '' as $$
declare
  v_sub uuid := (p ->> 'subscription_id')::uuid;
  v_actor uuid := (p ->> 'actor')::uuid;
  v_reason text := nullif(btrim(p ->> 'reason'), '');
  v_at timestamptz := now();
  s public.subscriptions;
  v_rules uuid[];
  v_lessons jsonb;
begin
  if v_sub is null or v_actor is null then
    raise exception 'cancel_unused_package needs subscription_id and actor' using errcode = '22023';
  end if;
  perform public.lock_courses(array[v_sub]);
  select * into s from public.subscriptions where id = v_sub for update;
  if s.id is null or s.student_id is distinct from coalesce((p ->> 'student_id')::uuid, s.student_id) then
    raise exception 'subscription_not_found' using errcode = 'P0001';
  end if;
  if s.status = 'cancelled' then
    raise exception 'already_cancelled' using errcode = 'P0001';
  end if;

  perform 1 from public.course_pauses cp where cp.student_id = s.student_id and cp.resumed_at is null for update;
  if exists (select 1 from public.course_pauses cp
              where cp.student_id = s.student_id and cp.resumed_at is null
                and cp.rule_ids && (select coalesce(array_agg(r.id), '{}') from public.schedule_rules r
                                     where r.subscription_id = v_sub)) then
    raise exception 'has_lessons: subscription %', v_sub using errcode = '23514';
  end if;

  select coalesce(array_agg(r.id order by r.id), '{}') into v_rules
    from public.schedule_rules r where r.subscription_id = v_sub and r.status in ('active', 'paused');
  perform 1 from public.schedule_rules r where r.id = any(v_rules) order by r.id for update;
  if exists (select 1 from public.course_pauses cp
              where cp.student_id = s.student_id and cp.resumed_at is null
                and cp.rule_ids && v_rules) then
    raise exception 'has_lessons: subscription %', v_sub using errcode = '23514';
  end if;
  if exists (select 1 from public.schedule_rule_students rs
              where rs.rule_id = any(v_rules) and rs.student_id <> s.student_id)
     or exists (select 1 from public.lessons l
                  join public.schedule_rules r on r.id = l.rule_id
                  join public.lesson_students ls on ls.lesson_id = l.id
                 where r.subscription_id = v_sub and l.status in ('scheduled', 'confirmed')
                   and l.starts_at >= v_at and ls.student_id <> s.student_id) then
    raise exception 'course_unattributed' using errcode = 'P0001';
  end if;
  delete from public.course_pause_lessons pl
   using public.course_pauses cp, public.lessons l, public.schedule_rules r
   where pl.pause_id = cp.id and cp.student_id = s.student_id and cp.resumed_at is null
     and l.id = pl.lesson_id and r.id = l.rule_id and r.subscription_id = v_sub;

  select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'status', l.status) order by l.id), '[]'::jsonb)
    into v_lessons
    from public.lessons l join public.schedule_rules r on r.id = l.rule_id
   where r.subscription_id = v_sub and l.status in ('scheduled', 'confirmed') and l.starts_at >= v_at;

  update public.schedule_rules r
     set status = 'ended',
         ends_on = greatest(r.starts_on - 1, least(coalesce(r.ends_on, (v_at at time zone r.tz)::date),
                                               (v_at at time zone r.tz)::date))
   where r.id = any(v_rules);
  perform public.apply_lesson_changes(jsonb_build_object('actor', v_actor, 'changes', (
    select coalesce(jsonb_agg(jsonb_build_object('id', l ->> 'id', 'from_status', l ->> 'status',
             'to_status', 'cancelled_by_admin', 'cancel_reason', v_reason, 'chargeable', false)), '[]'::jsonb)
      from jsonb_array_elements(v_lessons) l)));

  update public.subscriptions
     set status = 'cancelled', cancel_kind = 'unused', cancelled_at = v_at, cancelled_by = v_actor,
         cancel_reason = v_reason
   where id = v_sub;

  insert into public.audit_log (actor_id, entity, entity_id, action, before, after)
  select v_actor, 'schedule_rules', r, 'cancel', null,
         jsonb_build_object('via', 'cancel_unused_package', 'subscription_id', v_sub, 'reason', v_reason)
    from unnest(v_rules) r;
  return jsonb_build_object(
    'cancelled_lessons', (select coalesce(jsonb_agg(l -> 'id'), '[]'::jsonb) from jsonb_array_elements(v_lessons) l),
    'ended_rules', to_jsonb(v_rules));
end $$;
revoke execute on function public.cancel_unused_package(jsonb) from public, anon, authenticated;
grant execute on function public.cancel_unused_package(jsonb) to service_role;
