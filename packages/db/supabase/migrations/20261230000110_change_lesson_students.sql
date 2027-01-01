-- Puts a student on a lesson that is already booked, or takes one off (R-SCH-13): this lesson only,
-- or it and every later open lesson of its weekly rule, with the student's place on the rule too.
-- Nothing moves, and the teacher's hour stays as it is.
--   lesson_place_targets(lesson, student, scope, action): the lessons one call touches. The API
--     counts and checks them with it before the office confirms; the write takes the same ones.
--   lessons_set_local_date (20261001000110): a lesson moved between rules keeps its day.
--   change_lesson_students(p): the one write. p = {action add|remove, scope one|remaining,
--     lesson_id, student_id, counted, client_request_id, actor, messages, expected {starts_at,
--     ends_at, teacher_id, rule_id, student_ids, lessons}} -> {lessons, replayed}.
-- Locks: course:<package> of the rule and of the student, the teacher, the student's row, the rule,
-- the lessons by id: the order of change_course, course_pause_start and generate_rule_lessons.
-- A replay of the same client_request_id answers the first result (its audit row). Raised as P0001:
--   lesson_not_found, lesson_changed (not what the screen showed), lesson_not_open, lesson_past,
--   instant_lesson, trial_lesson, makeup_one_student, series_rule (not counted on the package),
--   no_rule, rule_not_active, course_paused, lesson_has_report, lesson_has_outcome,
--   already_on_lesson, lesson_full, student_clash, not_on_lesson, last_student, request_reused.
-- The student whose package the rule carries leaves the remaining lessons by a split: the rule ends
-- the day before, still with the package and its past lessons, and a copy without the package holds
-- the later ones for the others. So stopping that student's course afterwards takes nothing of theirs.
-- RLS / grants: security invoker, service role only; search_path stays empty.
-- SQL tests: e2e/tests/teaching/lesson-students/*.sql.spec.ts
-- MANUAL ROLLBACK, after the code's: drop function public.change_lesson_students(jsonb),
--   public.split_rule_without(uuid, uuid, uuid),
--   public.lesson_place_targets(uuid, uuid, text, text); then re-run lessons_set_local_date from
--   20261001000110_lesson_hardening.sql. Idempotent.

set local lock_timeout = '5s';

create or replace function public.lesson_place_targets(
  p_lesson uuid, p_student uuid, p_scope text, p_action text
) returns table (lesson_id uuid, starts_at timestamptz, ends_at timestamptz)
  language sql stable set search_path = '' as $$
  select t.id, t.starts_at, t.ends_at
    from public.lessons l
    join public.lessons t on t.id = l.id
      or (p_scope = 'remaining' and t.rule_id = l.rule_id and t.starts_at > l.starts_at
          and t.status in ('scheduled', 'confirmed') and t.makeup_of_id is null and not t.instant)
   where l.id = p_lesson
     and (p_action = 'add' or t.id = l.id or exists (
       select 1 from public.lesson_students ls where ls.lesson_id = t.id and ls.student_id = p_student))
   order by t.starts_at, t.id
$$;
revoke execute on function public.lesson_place_targets(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.lesson_place_targets(uuid, uuid, text, text) to service_role;

-- A lesson that goes to another rule still holds the day it was made for, also after its time was
-- edited (20261001000174): worked out again, its first day would look free to the generator.
create or replace function public.lessons_set_local_date() returns trigger
  language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if old.rule_id is not null and new.rule_id is not null and old.local_date is not null then
      new.local_date := old.local_date;
      return new;
    end if;
  end if;
  if new.rule_id is null then
    new.local_date := null;
  else
    select (new.starts_at at time zone r.tz)::date into new.local_date
      from public.schedule_rules r where r.id = new.rule_id;
  end if;
  return new;
end $$;

-- Every row of the rule from the lesson on goes to the copy, also cancelled and moved ones, and
-- every row that holds a later day: they keep the generator from writing those days again.
create or replace function public.split_rule_without(p_lesson uuid, p_student uuid, p_actor uuid) returns uuid
  language plpgsql set search_path = '' as $$
declare
  v_old uuid;
  v_new uuid;
  v_start timestamptz;
  v_day date;
begin
  select l.rule_id, l.starts_at, least(l.local_date, (l.starts_at at time zone r.tz)::date)
    into v_old, v_start, v_day
    from public.lessons l join public.schedule_rules r on r.id = l.rule_id where l.id = p_lesson;
  insert into public.schedule_rules (teacher_id, duration_min, start_time_local, tz, byday, starts_on,
      ends_on, meeting_link, package, created_by)
    select r.teacher_id, r.duration_min, r.start_time_local, r.tz, r.byday, v_day,
           case when r.ends_on is null then null else greatest(r.ends_on, v_day - 1) end,
           r.meeting_link, r.package, p_actor
      from public.schedule_rules r where r.id = v_old
    returning id into v_new;
  insert into public.schedule_rule_students (rule_id, student_id, counted)
    select v_new, rs.student_id, rs.counted from public.schedule_rule_students rs
     where rs.rule_id = v_old and rs.student_id <> p_student;
  update public.lessons set rule_id = v_new
   where rule_id = v_old and (starts_at >= v_start or local_date >= v_day);
  -- Nobody stays on the old rule without an open lesson there: it would hold up the other's course.
  delete from public.schedule_rule_students rs
   where rs.rule_id = v_old and rs.student_id <> p_student and not exists (
     select 1 from public.lessons o join public.lesson_students ls on ls.lesson_id = o.id
      where o.rule_id = v_old and ls.student_id = rs.student_id
        and o.status in ('scheduled', 'confirmed') and o.starts_at > now());
  update public.schedule_rules r
     set ends_on = greatest(r.starts_on - 1, least(coalesce(r.ends_on, v_day - 1), v_day - 1)),
         status = case when v_day - 1 < greatest(r.starts_on, (now() at time zone r.tz)::date)
                       then 'ended' else r.status end::public.schedule_rule_status
   where r.id = v_old;
  return v_new;
end $$;
revoke execute on function public.split_rule_without(uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.split_rule_without(uuid, uuid, uuid) to service_role;

create or replace function public.change_lesson_students(p jsonb) returns jsonb
  language plpgsql set search_path = '' as $$
declare
  v_action text := p ->> 'action';
  v_scope text := p ->> 'scope';
  v_actor uuid := (p ->> 'actor')::uuid;
  v_request uuid := (p ->> 'client_request_id')::uuid;
  v_lesson uuid := (p ->> 'lesson_id')::uuid;
  v_student uuid := (p ->> 'student_id')::uuid;
  v_counted boolean := (p ->> 'counted')::boolean;
  v_seen jsonb := p -> 'expected';
  v_done jsonb;
  v_on uuid[];
  v_ids uuid[];
  v_owner boolean := false;
  v_rule uuid;
  v_refused text;
  l public.lessons;
  r public.schedule_rules;
begin
  if v_request is null or v_lesson is null or v_student is null or jsonb_typeof(v_seen) is distinct from 'object'
     or coalesce(v_action, '') not in ('add', 'remove') or coalesce(v_scope, '') not in ('one', 'remaining')
     or (v_action = 'add' and v_counted is null) then
    raise exception 'change_lesson_students needs action, scope, lesson_id, student_id, client_request_id, expected, counted'
      using errcode = '22023';
  end if;
  select * into l from public.lessons where id = v_lesson;
  if l.id is null then
    raise exception 'lesson_not_found' using errcode = 'P0001';
  end if;
  perform public.lock_courses(array(
    select x.subscription_id from public.schedule_rules x where x.id = l.rule_id
    union
    select s.id from public.subscriptions s where s.student_id = v_student and s.status <> 'cancelled'));
  perform public.lock_teachers(array[l.teacher_id]);

  select a.after into v_done from public.audit_log a
   where a.entity = 'lessons' and a.entity_id = v_lesson and a.action in ('student_add', 'student_remove')
     and a.after ->> 'client_request_id' = v_request::text
   limit 1;
  if v_done is not null then
    if v_done ->> 'student_id' is distinct from v_student::text or v_done ->> 'action' is distinct from v_action
       or v_done ->> 'scope' is distinct from v_scope
       or (v_done ->> 'counted')::boolean is distinct from v_counted then
      raise exception 'request_reused' using errcode = 'P0001';
    end if;
    return jsonb_build_object('lessons', v_done -> 'lessons', 'replayed', true);
  end if;

  perform 1 from public.students s where s.id = v_student for no key update;
  select * into r from public.schedule_rules x where x.id = l.rule_id for update;
  select array_agg(t.lesson_id order by t.starts_at, t.lesson_id) into v_ids
    from public.lesson_place_targets(v_lesson, v_student, v_scope, v_action) t;
  perform 1 from public.lessons t where t.id = any(v_ids) order by t.id for update;
  -- Again under the locks: a lesson settled, moved or made meanwhile.
  select * into l from public.lessons where id = v_lesson;
  select array_agg(t.lesson_id order by t.starts_at, t.lesson_id) into v_ids
    from public.lesson_place_targets(v_lesson, v_student, v_scope, v_action) t;
  select coalesce(array_agg(ls.student_id), '{}') into v_on
    from public.lesson_students ls where ls.lesson_id = v_lesson;
  v_owner := exists (select 1 from public.subscriptions s
                      where s.id = r.subscription_id and s.student_id = v_student);

  v_refused := case
    when l.status not in ('scheduled', 'confirmed') then 'lesson_not_open'
    when l.starts_at <= now() then 'lesson_past'
    when l.instant then 'instant_lesson'
    when r.package = 'trial' then 'trial_lesson'
    when l.makeup_of_id is not null then 'makeup_one_student'
    when r.counted_on <> 'package' then 'series_rule'
    when v_action = 'add' and v_student = any(v_on) then 'already_on_lesson'
    when v_action = 'remove' and v_student <> all(v_on) then 'not_on_lesson'
    when date_trunc('milliseconds', l.starts_at) is distinct from (v_seen ->> 'starts_at')::timestamptz
      or date_trunc('milliseconds', l.ends_at) is distinct from (v_seen ->> 'ends_at')::timestamptz
      or l.teacher_id is distinct from (v_seen ->> 'teacher_id')::uuid
      or l.rule_id is distinct from (v_seen ->> 'rule_id')::uuid
      or cardinality(v_ids) is distinct from (v_seen ->> 'lessons')::int
      or cardinality(v_on) <> jsonb_array_length(v_seen -> 'student_ids')
      or exists (select 1 from jsonb_array_elements_text(v_seen -> 'student_ids') x where x::uuid <> all(v_on))
      then 'lesson_changed'
    when v_scope = 'remaining' and l.rule_id is null then 'no_rule'
    when r.status = 'paused' or exists (
      select 1 from public.course_pauses cp
       where cp.resumed_at is null
         and (cp.student_id = v_student or l.rule_id = any(cp.rule_ids)
              or (v_owner and l.rule_id = any(cp.shared_rule_ids)))) then 'course_paused'
    when v_scope = 'remaining' and r.status <> 'active' then 'rule_not_active'
    when exists (select 1 from public.lesson_reports t where t.lesson_id = any(v_ids)) then 'lesson_has_report'
    when exists (select 1 from public.lesson_students ls
                  where ls.lesson_id = any(v_ids) and ls.attendance is not null) then 'lesson_has_outcome'
    when v_action = 'add' and cardinality(v_on) >= 10 then 'lesson_full'
    when v_action = 'add' and exists (
      select 1 from public.lesson_students ls
        join public.lessons o on o.id = ls.lesson_id
        join public.lessons t on t.id = any(v_ids) and o.starts_at < t.ends_at and o.ends_at > t.starts_at
       where ls.student_id = v_student and o.id <> all(v_ids)
         and o.status in ('scheduled', 'confirmed', 'completed', 'late', 'no_show')) then 'student_clash'
    when v_action = 'remove' and (
      exists (select 1 from unnest(v_ids) t
               where not exists (select 1 from public.lesson_students ls
                                  where ls.lesson_id = t and ls.student_id <> v_student))
      or (v_scope = 'remaining' and not exists (
        select 1 from public.schedule_rule_students rs
         where rs.rule_id = l.rule_id and rs.student_id <> v_student))) then 'last_student'
  end;
  if v_refused is not null then
    raise exception '%', v_refused using errcode = 'P0001';
  end if;

  if v_action = 'add' then
    if v_scope = 'remaining' then
      insert into public.schedule_rule_students (rule_id, student_id, counted)
        values (l.rule_id, v_student, v_counted)
        on conflict (rule_id, student_id) do update set counted = excluded.counted;
    end if;
    insert into public.lesson_students (lesson_id, student_id)
      select t, v_student from unnest(v_ids) t on conflict do nothing;
    -- Not in the insert: a new row first takes what the rule says of this student.
    update public.lesson_students set counted = v_counted, chargeable = v_counted
     where lesson_id = any(v_ids) and student_id = v_student;
    update public.students set teacher_id = l.teacher_id where id = v_student and teacher_id is null;
    insert into public.messages (direction, phone_e164, guardian_id, lesson_id, template_key,
                                 template_params, status, dedup_key, scheduled_for, created_by)
      select 'outbound', m.phone_e164, m.guardian_id, v_lesson, m.template_key, m.template_params, 'queued',
             'booking_confirmation:' || v_lesson || ':' || m.guardian_id || ':' || v_request, now(), v_actor
        from jsonb_to_recordset(coalesce(p -> 'messages', '[]'::jsonb)) as m(
          phone_e164 text, guardian_id uuid, template_key text, template_params jsonb)
      on conflict (dedup_key) do nothing;
  else
    delete from public.lesson_students where lesson_id = any(v_ids) and student_id = v_student;
    -- What waits for a family that has nobody left on the lesson does not go out.
    delete from public.messages m
     where m.direction = 'outbound' and m.status = 'queued' and m.lesson_id = any(v_ids)
       and m.guardian_id = (select s.guardian_id from public.students s where s.id = v_student)
       and not exists (select 1 from public.lesson_students ls
                         join public.students s on s.id = ls.student_id
                        where ls.lesson_id = m.lesson_id and s.guardian_id = m.guardian_id);
    if v_scope = 'remaining' and v_owner then
      v_rule := public.split_rule_without(v_lesson, v_student, v_actor);
    elsif v_scope = 'remaining' then
      delete from public.schedule_rule_students where rule_id = l.rule_id and student_id = v_student;
    end if;
  end if;

  -- The calendar's outbox hears lesson rows only, and here a lesson's students changed.
  if public.google_sync_on() then
    perform public.google_sync_enqueue_lesson(t, true) from unnest(v_ids) t;
  end if;
  insert into public.audit_log (actor_id, entity, entity_id, action, before, after)
    values (v_actor, 'lessons', v_lesson, 'student_' || v_action,
      jsonb_build_object('student_ids', to_jsonb(v_on), 'rule_id', l.rule_id),
      jsonb_build_object('action', v_action, 'scope', v_scope, 'student_id', v_student, 'counted', v_counted,
                         'lessons', to_jsonb(v_ids), 'new_rule_id', v_rule, 'client_request_id', v_request));
  return jsonb_build_object('lessons', to_jsonb(v_ids), 'replayed', false);
end $$;
revoke execute on function public.change_lesson_students(jsonb) from public, anon, authenticated;
grant execute on function public.change_lesson_students(jsonb) to service_role;
