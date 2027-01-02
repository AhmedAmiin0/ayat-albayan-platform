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
-- 4. change_lesson_students(p) (latest: 20261230000110): a student without a teacher who is added to
--    a stand-in's lesson gets the regular teacher of that lesson. With the stand-in as the lasting
--    teacher, 2 and 3 would let them read the student and the family's phones for good. Every other
--    line is the same function.
-- While the part is off 2 and 3 answer exactly as before: the added condition is true for every row.
-- The switch is read once for the whole query. A further condition on a lesson goes in as
-- one line of its own beside the others. Called with the service role only. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback): run again the body of teacher_student_ids of
--   20261229000820 (with create or replace), the body of teacher_thread_phones of 20261015000441
--   and the body of change_lesson_students of 20261230000110, then drop the function
--   hr_leave_lessons_on().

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
  v_on_rule boolean := false;
  v_alone timestamptz;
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
    select s.id from public.subscriptions s
     where s.status <> 'cancelled' and s.student_id in (
       select v_student
       union select rs.student_id from public.schedule_rule_students rs where rs.rule_id = l.rule_id
       union select ls.student_id from public.lesson_students ls where ls.lesson_id = l.id)));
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
  select coalesce(array_agg(t.lesson_id order by t.starts_at, t.lesson_id), '{}') into v_ids
    from public.lesson_place_targets(v_lesson, v_student, v_scope, v_action) t;
  select coalesce(array_agg(ls.student_id), '{}') into v_on
    from public.lesson_students ls where ls.lesson_id = v_lesson;
  v_owner := exists (select 1 from public.subscriptions s
                      where s.id = r.subscription_id and s.student_id = v_student);
  v_on_rule := exists (select 1 from public.schedule_rule_students rs
                        where rs.rule_id = l.rule_id and rs.student_id = v_student);
  -- The first of the lessons that would be left without anybody.
  select min(t.starts_at) into v_alone from public.lessons t
   where v_action = 'remove' and t.id = any(v_ids) and not exists (
     select 1 from public.lesson_students ls where ls.lesson_id = t.id and ls.student_id <> v_student);

  v_refused := case
    when l.status not in ('scheduled', 'confirmed') then 'lesson_not_open'
    when l.starts_at <= now() then 'lesson_past'
    when l.instant then 'instant_lesson'
    when r.package = 'trial' then 'trial_lesson'
    when l.makeup_of_id is not null then 'makeup_one_student'
    when r.counted_on <> 'package' then 'series_rule'
    when v_action = 'add' and v_student = any(v_on) then 'already_on_lesson'
    when v_action = 'remove' and v_student <> all(v_on) and not (v_scope = 'remaining' and v_on_rule)
      then 'not_on_lesson'
    when date_trunc('milliseconds', l.starts_at) is distinct from (v_seen ->> 'starts_at')::timestamptz
      or date_trunc('milliseconds', l.ends_at) is distinct from (v_seen ->> 'ends_at')::timestamptz
      or l.teacher_id is distinct from (v_seen ->> 'teacher_id')::uuid
      or l.rule_id is distinct from (v_seen ->> 'rule_id')::uuid
      or cardinality(v_ids) is distinct from (v_seen ->> 'lessons')::int
      or cardinality(v_on) <> jsonb_array_length(v_seen -> 'student_ids')
      or exists (select 1 from jsonb_array_elements_text(v_seen -> 'student_ids') x where x::uuid <> all(v_on))
      then 'lesson_changed'
    when v_scope = 'remaining' and l.rule_id is null then 'no_rule'
    when v_action = 'remove' and v_scope = 'remaining' and v_owner then 'course_owner'
    when exists (select 1 from public.course_pauses cp
                  where cp.resumed_at is null and cp.student_id = v_student)
      or (v_action = 'add' and (r.status = 'paused' or exists (
        select 1 from public.course_pauses cp
         where cp.resumed_at is null and (l.rule_id = any(cp.rule_ids) or cp.student_id = (
           select s.student_id from public.subscriptions s where s.id = r.subscription_id))))) then 'course_paused'
    when v_scope = 'remaining' and r.status = 'ended' then 'rule_not_active'
    when exists (select 1 from public.lesson_reports t where t.lesson_id = any(v_ids) and t.status <> 'draft')
      then 'lesson_has_report'
    when exists (select 1 from public.lesson_students ls
                  where ls.lesson_id = any(v_ids) and ls.attendance is not null) then 'lesson_has_outcome'
    when v_action = 'add' and exists (
      select 1 from public.lesson_students ls where ls.lesson_id = any(v_ids) and ls.student_id <> v_student
       group by ls.lesson_id having count(*) >= 10) then 'lesson_full'
    when v_action = 'add' and exists (
      select 1 from public.lesson_students ls
        join public.lessons o on o.id = ls.lesson_id
        join public.lessons t on t.id = any(v_ids) and o.starts_at < t.ends_at and o.ends_at > t.starts_at
       where ls.student_id = v_student and o.id <> all(v_ids)
         and o.status in ('scheduled', 'confirmed', 'completed', 'late', 'no_show')) then 'student_clash'
    when v_action = 'remove' and v_scope = 'remaining' and v_on_rule and not exists (
      select 1 from public.schedule_rule_students rs
       where rs.rule_id = l.rule_id and rs.student_id <> v_student) then 'last_of_rule'
    -- Alone because the others of the group are paused: they come back to these lessons first.
    when v_alone is not null and v_scope = 'remaining' and r.subscription_id is null and exists (
      select 1 from public.schedule_rule_students rs
        join public.course_pauses cp on cp.student_id = rs.student_id and cp.resumed_at is null
       where rs.rule_id = l.rule_id and rs.student_id <> v_student) then 'course_paused'
    when v_alone is not null then 'last_student'
  end;
  if v_refused is not null then
    raise exception '%', v_refused using errcode = 'P0001', detail = case v_refused
      when 'last_student' then concat('|', to_jsonb(v_alone)#>>'{}') else '' end;
  end if;

  if v_scope = 'remaining' then
    -- Before anybody joins or leaves: the one family of the rule without a receipt of its own.
    update public.invoices i set guardian_id = f.guardian_id
      from (select min(s.guardian_id::text)::uuid as guardian_id
              from public.schedule_rule_students rs join public.students s on s.id = rs.student_id
             where rs.rule_id = l.rule_id and not (v_action = 'add' and rs.student_id = v_student)
               and not exists (select 1 from public.invoices o
                                where o.rule_id = l.rule_id and o.guardian_id = s.guardian_id)
            having count(distinct s.guardian_id) = 1) f
     where i.rule_id = l.rule_id and i.guardian_id is null
       and (v_action = 'remove'
            or f.guardian_id is distinct from (select s.guardian_id from public.students s where s.id = v_student));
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
    update public.students set teacher_id = coalesce(l.stand_in_for, l.teacher_id) where id = v_student and teacher_id is null;
    insert into public.messages (direction, phone_e164, guardian_id, lesson_id, template_key,
                                 template_params, status, dedup_key, scheduled_for, created_by)
      select 'outbound', m.phone_e164, m.guardian_id, v_lesson, m.template_key, m.template_params, 'queued',
             'booking_confirmation:' || v_lesson || ':' || m.guardian_id || ':' || v_request, now(), v_actor
        from jsonb_to_recordset(coalesce(p -> 'messages', '[]'::jsonb)) as m(
          phone_e164 text, guardian_id uuid, template_key text, template_params jsonb)
      on conflict (dedup_key) do nothing;
  else
    delete from public.lesson_students where lesson_id = any(v_ids) and student_id = v_student;
    -- What waits for a family that has nobody left on the lesson does not go out, nor the student's
    -- own way into the classroom while a brother or sister stays (its key names the student third).
    delete from public.messages m
     where m.direction = 'outbound' and m.status = 'queued' and m.lesson_id = any(v_ids)
       and m.guardian_id = (select s.guardian_id from public.students s where s.id = v_student)
       and ((m.template_key = 'lesson_join_link' and split_part(m.dedup_key, ':', 3) = v_student::text)
            or not exists (select 1 from public.lesson_students ls
                             join public.students s on s.id = ls.student_id
                            where ls.lesson_id = m.lesson_id and s.guardian_id = m.guardian_id));
    if v_scope = 'remaining' then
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
                         'lessons', to_jsonb(v_ids), 'client_request_id', v_request));
  return jsonb_build_object('lessons', to_jsonb(v_ids), 'replayed', false);
end $$;
revoke execute on function public.change_lesson_students(jsonb) from public, anon, authenticated;
grant execute on function public.change_lesson_students(jsonb) to service_role;
