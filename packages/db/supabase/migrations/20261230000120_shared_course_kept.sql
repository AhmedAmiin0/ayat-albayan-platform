-- A course never takes the lessons another family shares with it (R-SCH-14). One rule says when a
-- course is shared, and every flow asks it, so that they cannot drift apart:
--   course_ties(package, at): a row per student in the way. kind «guest»: another student on the
--     weekly rules of this package, or on one of their open lessons. kind «group»: the same on a
--     rule without a package that both stand on. kind «place»: the package's own student has a
--     place on another student's weekly rule or an open lesson of it, also alone on it.
--   course_tie(package, flow): the first of them that stops this flow, as {student_id, starts_at}:
--     the student to take off and the lesson to open. stop: every tie; whoever stops leaves the
--     group, so there it names the student. change: a guest or the group, and in a group the student
--     again when they joined it later or have a weekly rule of their own. pause: a guest on a rule
--     with a package (a group booked together pauses as before). cancel (a package made by
--     mistake): a guest on such a rule, or a place that counts on the package.
--   student_pause_tie(student): the same for a pause, which works on the student.
--   package_to_book(student, package): the lessons of the package without a date (R-SCH-13): what it
--     has left minus the counted lessons ahead it will pay for, in the order of its balance view.
--     null for a student who never had a counted place on another student's course.
--   lessons_elsewhere(package, from): how many of its lessons are on another student's course, past
--     and ahead. A change of the package's own course leaves them, so it plans that many fewer.
-- A weekly place ties while its rule is paused or still has an open lesson to open it from, and a
-- group also while one of it is paused (they come back first); the way
-- out is always change_lesson_students (20261230000110), once a paused course is resumed: it takes
-- no paused student off, so the tie of one carries no lesson to open.
--   course_rules_of (20261030000991): an untied rule is the student's only while the place counts.
--   course_stop_plan (20261030000991): unattributed too while tied, and the tie itself.
--   change_course, cancel_unused_package, course_pause_start (20261229000400): refused while tied.
-- Every other line of the five is the same text, search_path and grants. Changes no rows; while no
-- rule with a package has a second student each answers what it did before.
-- RLS / grants: security invoker, service role only.
-- SQL tests: e2e/tests/teaching/lesson-places/{shared-course,guest-course,ways-out,to-book,elsewhere}
--   .sql.spec.ts
-- MANUAL ROLLBACK: only once every added student is taken off, which the code goes back after too
--   (20261230000100). Then run again, each from the file named above, only the
--   statements «create or replace function» of the five; then drop function
--   public.lessons_elsewhere(uuid, date),
--   public.package_to_book(uuid, uuid), public.student_pause_tie(uuid), public.course_tie(uuid, text),
--   public.course_ties(uuid, timestamptz), public.rule_lesson_of(uuid, uuid, timestamptz).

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
  select r.id, true, true, null::date, null::date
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
     and rs.counted
     and r.package is distinct from 'trial'
     and (nxt.starts_on is null or r.starts_on < nxt.starts_on)
     and (r.ends_on is null or r.ends_on >= s.starts_on)
$$;
revoke execute on function public.course_rules_of(uuid) from public, anon, authenticated;
grant execute on function public.course_rules_of(uuid) to service_role;

-- The open lesson of a rule to take the student off from: one that holds them, else any.
create or replace function public.rule_lesson_of(p_rule uuid, p_student uuid, p_at timestamptz) returns timestamptz
  language sql stable set search_path = '' as $$
  select l.starts_at from public.lessons l
   where l.rule_id = p_rule and l.status in ('scheduled', 'confirmed') and l.starts_at >= p_at
   order by exists (select 1 from public.lesson_students ls
                     where ls.lesson_id = l.id and ls.student_id = p_student) desc, l.starts_at
   limit 1
$$;
revoke execute on function public.rule_lesson_of(uuid, uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.rule_lesson_of(uuid, uuid, timestamptz) to service_role;

create or replace function public.course_ties(p_subscription uuid, p_at timestamptz)
  returns table (kind text, linked boolean, counted boolean, student_id uuid, rule_id uuid, starts_at timestamptz)
  language sql stable set search_path = '' as $$
  with s as (
    select s.student_id from public.subscriptions s where s.id = p_subscription
  ), course as (
    select c.rule_id, c.linked, c.from_on, c.until_on, r.status
      from public.course_rules_of(p_subscription) c join public.schedule_rules r on r.id = c.rule_id
  ), held as (
    -- The open lessons the student is on, with whose weekly rule they come from.
    select l.rule_id, l.starts_at, ls.counted
      from s join public.lesson_students ls on ls.student_id = s.student_id
      join public.lessons l on l.id = ls.lesson_id
     where l.status in ('scheduled', 'confirmed') and l.starts_at >= p_at and l.rule_id is not null
  ), ids as (
    select h.rule_id from held h
    union
    select rs.rule_id from s join public.schedule_rule_students rs on rs.student_id = s.student_id
  ), others as (
    -- Weekly rules that are not the student's own: another's package, or none and no counted place.
    select r.id, r.status from ids
      join public.schedule_rules r on r.id = ids.rule_id
      cross join s
      left join public.subscriptions o on o.id = r.subscription_id
     where r.counted_on = 'package' and r.package is distinct from 'trial'
       and case when o.id is not null then o.student_id <> s.student_id
                else not exists (select 1 from public.schedule_rule_students rs
                                  where rs.rule_id = r.id and rs.student_id = s.student_id and rs.counted) end
  )
  select case when c.linked then 'guest' else 'group' end, c.linked, rs.counted, rs.student_id, c.rule_id, n.starts_at
    from s cross join course c
    join public.schedule_rule_students rs on rs.rule_id = c.rule_id and rs.student_id <> s.student_id
    cross join lateral (select public.rule_lesson_of(c.rule_id, rs.student_id, p_at) as starts_at) n
   where c.status = 'paused' or (c.status = 'active' and n.starts_at is not null)
      or (c.status = 'active' and not c.linked and exists (
        select 1 from public.schedule_rule_students m
          join public.course_pauses cp on cp.student_id = m.student_id and cp.resumed_at is null
         where m.rule_id = c.rule_id))
  union all
  select case when c.linked or g.student_id is null then 'guest' else 'group' end, c.linked, ls.counted, ls.student_id, c.rule_id, l.starts_at
    from s cross join course c
    join public.lessons l on l.rule_id = c.rule_id and l.status in ('scheduled', 'confirmed') and l.starts_at >= p_at
    join public.lesson_students ls on ls.lesson_id = l.id and ls.student_id <> s.student_id
    left join public.schedule_rule_students g on g.rule_id = c.rule_id and g.student_id = ls.student_id
   where (c.from_on is null or l.local_date >= c.from_on) and (c.until_on is null or l.local_date < c.until_on)
  union all
  select 'place', false, rs.counted, rs.student_id, o.id, n.starts_at
    from s cross join others o
    join public.schedule_rule_students rs on rs.rule_id = o.id and rs.student_id = s.student_id
    cross join lateral (select public.rule_lesson_of(o.id, rs.student_id, p_at) as starts_at) n
   where o.status = 'paused' or (o.status = 'active' and n.starts_at is not null)
  union all
  select 'place', false, h.counted, s.student_id, o.id, h.starts_at
    from s cross join others o join held h on h.rule_id = o.id
$$;
revoke execute on function public.course_ties(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.course_ties(uuid, timestamptz) to service_role;

create or replace function public.course_tie(p_subscription uuid, p_flow text) returns jsonb
  language sql stable set search_path = '' as $$
  select jsonb_build_object(
           'student_id', who.id,
           'starts_at', case
             when exists (select 1 from public.course_pauses cp
                           where cp.student_id = who.id and cp.resumed_at is null) then null
             when leaves.own then public.rule_lesson_of(t.rule_id, s.student_id, now())
             else t.starts_at end)
    from public.subscriptions s cross join lateral public.course_ties(s.id, now()) t
    cross join lateral (
      select t.kind = 'group' and (p_flow = 'stop'
        or exists (select 1 from public.schedule_rules o where o.subscription_id = s.id)
        or (select rs.created_at from public.schedule_rule_students rs
             where rs.rule_id = t.rule_id and rs.student_id = s.student_id)
           > (select rs.created_at from public.schedule_rule_students rs
               where rs.rule_id = t.rule_id and rs.student_id = t.student_id)) as own) leaves
    cross join lateral (
      select case when leaves.own then s.student_id else t.student_id end as id) who
   where s.id = p_subscription
     and case p_flow
           when 'stop' then true
           when 'change' then t.kind in ('guest', 'group')
           when 'pause' then t.kind = 'guest' and t.linked
           when 'cancel' then (t.kind = 'guest' and t.linked) or (t.kind = 'place' and t.counted)
         end
   order by t.starts_at nulls last, t.student_id limit 1
$$;
revoke execute on function public.course_tie(uuid, text) from public, anon, authenticated;
grant execute on function public.course_tie(uuid, text) to service_role;

create or replace function public.student_pause_tie(p_student uuid) returns jsonb
  language sql stable set search_path = '' as $$
  select t.tie from public.subscriptions s
    cross join lateral (select public.course_tie(s.id, 'pause') as tie) t
   where s.student_id = p_student and s.status <> 'cancelled' and t.tie is not null
   order by t.tie ->> 'starts_at' nulls last limit 1
$$;
revoke execute on function public.student_pause_tie(uuid) from public, anon, authenticated;
grant execute on function public.student_pause_tie(uuid) to service_role;

create or replace function public.package_to_book(p_student uuid, p_subscription uuid) returns integer
  language sql stable set search_path = '' as $$
  with places as (
    select ls.lesson_id, ls.counted, ls.chargeable, false as cancelled
      from public.lesson_students ls where ls.student_id = p_student
    union all
    -- What an open pause took away comes back with the student.
    select pl.lesson_id, pl.counted_before, pl.counted_before and pl.chargeable_before, pl.kind = 'cancelled'
      from public.course_pauses cp join public.course_pause_lessons pl on pl.pause_id = cp.id
     where cp.student_id = p_student and cp.resumed_at is null
  ), held as (
    select p.counted, p.chargeable, l.starts_at, l.ends_at, l.rule_id, r.subscription_id,
           (p.cancelled and l.status = 'cancelled_by_admin') or l.status in ('scheduled', 'confirmed') as is_open,
           coalesce(r.counted_on, 'package') = 'package' as on_package
      from places p
      join public.lessons l on l.id = p.lesson_id
      left join public.schedule_rules r on r.id = l.rule_id
     where r.package is distinct from 'trial' and l.makeup_of_id is null and not l.instant
  ), packages as (
    select s.id, s.starts_on,
           case when s.cancel_kind = 'stopped' then 0 else greatest(0, b.remaining) end as remaining,
           row_number() over (order by s.starts_on, s.created_at, s.id) as n
      from public.subscriptions s join public.v_subscription_balance b on b.subscription_id = s.id
     where s.student_id = p_student
  ), ahead as (
    select count(*) as lessons from held h join public.students st on st.id = p_student
     where h.chargeable and h.is_open and h.ends_at > now()
       and (h.starts_at at time zone st.tz)::date >= (select min(k.starts_on) from packages k)
  )
  select (k.remaining - least(k.remaining, greatest(0, ahead.lessons - (
           select coalesce(sum(e.remaining), 0) from packages e where e.n < k.n))))::int
    from packages k cross join ahead
   where k.id = p_subscription and exists (
     select 1 from held h left join public.subscriptions o on o.id = h.subscription_id
      where h.counted and h.on_package
        and (o.student_id <> p_student or (o.id is null and exists (
               select 1 from public.schedule_rule_students rs where rs.rule_id = h.rule_id)
             and not exists (select 1 from public.schedule_rule_students rs
                              where rs.rule_id = h.rule_id and rs.student_id = p_student
                                and rs.counted))))
$$;
revoke execute on function public.package_to_book(uuid, uuid) from public, anon, authenticated;
grant execute on function public.package_to_book(uuid, uuid) to service_role;

-- A lesson belongs to the package in whose days it lies, as one of a rule without a package does
-- (course_rules_of): from its first day, or p_from when a change moves it back, to the next one's.
create or replace function public.lessons_elsewhere(p_subscription uuid, p_from date)
  returns integer language sql stable set search_path = '' as $$
  with s as (
    select s.student_id, st.tz, least(s.starts_on, p_from) as from_on, (
             select min(o.starts_on) from public.subscriptions o
              where o.student_id = s.student_id and o.id <> s.id
                and (o.status <> 'cancelled' or o.cancel_kind = 'stopped')
                and (o.starts_on, o.created_at, o.id)
                  > (least(s.starts_on, p_from), s.created_at, s.id)
           ) as until_on
      from public.subscriptions s join public.students st on st.id = s.student_id
     where s.id = p_subscription
  )
  select count(*)::int
    from s
    join public.lesson_students ls on ls.student_id = s.student_id
    join public.lessons l on l.id = ls.lesson_id
    join public.schedule_rules r on r.id = l.rule_id
    left join public.subscriptions o on o.id = r.subscription_id
   where ls.counted and ls.chargeable and not l.instant and l.makeup_of_id is null
     and l.status in ('scheduled', 'confirmed', 'completed', 'late', 'no_show', 'excused')
     and r.counted_on = 'package' and r.package is distinct from 'trial'
     and (l.starts_at at time zone s.tz)::date >= s.from_on
     and (s.until_on is null or (l.starts_at at time zone s.tz)::date < s.until_on)
     and case when o.id is not null then o.student_id <> s.student_id
              else exists (select 1 from public.schedule_rule_students rs where rs.rule_id = r.id)
                and not exists (select 1 from public.schedule_rule_students rs
                                 where rs.rule_id = r.id and rs.student_id = s.student_id
                                   and rs.counted) end
$$;
revoke execute on function public.lessons_elsewhere(uuid, date) from public, anon, authenticated;
grant execute on function public.lessons_elsewhere(uuid, date) to service_role;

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
  ), tie as (
    select public.course_tie(p_subscription, 'stop') as tie
  )
  select jsonb_build_object(
    'rule_ids', coalesce((select jsonb_agg(id order by id) from running), '[]'::jsonb),
    'lessons', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'status', status) order by id) from open),
                        '[]'::jsonb),
    'unattributed', exists (select 1 from running where not clean) or exists (select 1 from open where not clean)
      or exists (select 1 from tie where tie is not null),
    'tie', (select tie from tie))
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
  perform public.raise_course_tie(public.course_tie(v_sub, 'change'));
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
  perform public.raise_course_tie(public.course_tie(v_sub, 'cancel'));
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

create or replace function public.course_pause_start(p jsonb) returns jsonb
  language plpgsql set search_path = '' as $$
declare
  v_actor uuid := (p ->> 'actor')::uuid;
  v_from date := (p ->> 'from_date')::date;
  v_until date := (p ->> 'until_date')::date;
  st public.students;
  v_rules uuid[];
  v_shared uuid[];
  v_id uuid;
  v_window jsonb;
  v_begin jsonb := '{}';
begin
  perform public.lock_student_courses((p ->> 'student_id')::uuid);
  select * into st from public.students where id = (p ->> 'student_id')::uuid for update;
  if st.id is null then raise exception 'student_not_found' using errcode = 'P0001'; end if;
  if v_from < (now() at time zone 'Asia/Riyadh')::date then raise exception 'date_in_past' using errcode = 'P0001'; end if;
  if v_until < v_from then raise exception 'invalid_range' using errcode = 'P0001'; end if;
  if exists (select 1 from public.course_pauses c where c.student_id = st.id and c.resumed_at is null) then
    raise exception 'already_paused' using errcode = 'P0001';
  end if;
  -- Rule row locks serialise with generate_rule_lessons (it locks the rule first).
  perform 1 from public.schedule_rules r
   where r.status = 'active' and r.id in (select rs.rule_id from public.schedule_rule_students rs where rs.student_id = st.id)
   order by r.id for update;
  perform public.raise_course_tie(public.student_pause_tie(st.id));
  with mine as (
    select r.id, (select count(*) from public.schedule_rule_students o where o.rule_id = r.id) as n
    from public.schedule_rules r
    join public.schedule_rule_students rs on rs.rule_id = r.id and rs.student_id = st.id
    where r.status = 'active' and (r.ends_on is null or r.ends_on >= v_from)
  ) select coalesce(array_agg(id) filter (where n = 1), '{}'), coalesce(array_agg(id) filter (where n > 1), '{}')
      into v_rules, v_shared from mine;
  insert into public.course_pauses (student_id, rule_ids, shared_rule_ids, from_date, until_date, reason,
                                    student_status_before, created_by)
  values (st.id, v_rules, v_shared, v_from, v_until, nullif(btrim(p ->> 'reason'), ''), st.status, v_actor)
  returning id into v_id;
  v_window := public.course_pause_window(v_id);
  perform public.course_pause_audit(v_actor, 'course_pauses', v_id, 'create', jsonb_build_object('after',
    jsonb_build_object('student_id', st.id, 'from', v_from, 'until', v_until, 'rule_ids', to_jsonb(v_rules),
                       'shared_rule_ids', to_jsonb(v_shared)) || v_window));
  if v_from <= (now() at time zone 'Asia/Riyadh')::date then
    v_begin := public.course_pause_begin(jsonb_build_object('pause_id', v_id, 'actor', v_actor));
  end if;
  return jsonb_build_object('id', v_id, 'student_id', st.id, 'started', coalesce((v_begin ->> 'started')::boolean, false),
    'cancelled', to_jsonb(array(select distinct x from jsonb_array_elements_text(coalesce(v_window -> 'cancelled', '[]') || coalesce(v_begin -> 'cancelled', '[]')) x)),
    'left', to_jsonb(array(select distinct x from jsonb_array_elements_text(coalesce(v_window -> 'left', '[]') || coalesce(v_begin -> 'left', '[]')) x)));
end $$;
revoke execute on function public.course_pause_start(jsonb) from public, anon, authenticated;
grant execute on function public.course_pause_start(jsonb) to service_role;

-- An ordinary cancel of a package asks course_tie now, so the gateway reads the functions again.
notify pgrst, 'reload schema';
