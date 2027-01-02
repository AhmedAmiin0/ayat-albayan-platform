-- module: hr
-- A stand-in for one lesson keeps the family's confirmation (docs/83-hr.md §5.4).
--
-- apply_lesson_changes (latest: 20261230000100) reads two more optional keys of a new lesson:
--   stand_in_for: the teacher it was taken from; lessons_stand_in_inherit (20270101000250) settles
--     whose lesson it is.
--   keep_confirmed: the new row starts as «confirmed», with the time and person of the former
--     row's confirmation. Only at the same start, and only when this very call closes the former
--     row from «confirmed»: a confirmation is for one hour, and it must still be there now.
--     teacher_confirmed_at is never copied: another teacher has not said they will attend.
-- and one of its own:
--   waiting_in_leave {lesson_id, time_off_id}: the answer of the page of a leave. Once it holds the
--     lesson, the call asks again whether it still waits there (lessons_undecided_in_leave,
--     20270101000290), and raises leave_decided when it does not: «as usual» locks the same row,
--     so of two people who answer at once only the first is heard.
-- A call without the keys writes what it wrote before. Every other line is the same function,
-- search_path and grants.
-- Expand only, idempotent. Runs before the API that sends the keys.
--
-- MANUAL ROLLBACK (after the code rollback): re-run apply_lesson_changes from
--   20261230000100_lesson_place_counted.sql.

set local lock_timeout = '5s';

create or replace function public.apply_lesson_changes(p jsonb) returns void
  language plpgsql set search_path = '' as $$
declare
  v_actor uuid := (p ->> 'actor')::uuid;
  c record;
begin
  -- The teachers of the lessons it changes too, before any row lock: change_course moves lessons
  -- in one call and inserts in a later one, and edit_lesson_time takes the teacher, then the row.
  perform public.lock_teachers(array(
    select (x ->> 'teacher_id')::uuid from jsonb_array_elements(coalesce(p -> 'lessons', '[]'::jsonb)) x
    union
    select l.teacher_id from public.lessons l
     where l.id in (select (ch ->> 'id')::uuid
                      from jsonb_array_elements(coalesce(p -> 'changes', '[]'::jsonb)) ch)));

  if p ? 'waiting_in_leave' then
    perform 1 from public.lessons l
      where l.id = (p -> 'waiting_in_leave' ->> 'lesson_id')::uuid for update;
    if not exists (
      select 1 from public.lessons_undecided_in_leave(
             array[(p -> 'waiting_in_leave' ->> 'lesson_id')::uuid]) as waits(id)
        join public.lessons l on l.id = waits.id
        join public.teacher_time_off o on o.teacher_id = l.teacher_id
         and l.starts_at < o.ends_at and l.ends_at > o.starts_at
       where o.id = (p -> 'waiting_in_leave' ->> 'time_off_id')::uuid) then
      raise exception 'leave_decided' using errcode = 'P0001';
    end if;
  end if;

  if p ? 'end_rule' then
    -- Ended now when nothing is left: the last day is before today or before the rule starts.
    update public.schedule_rules s
       set ends_on = greatest(s.starts_on - 1, e.ends_on),
           status = case
             when e.ends_on < greatest(s.starts_on, (now() at time zone s.tz)::date) then 'ended'
             else 'active' end::public.schedule_rule_status
      from (select (p -> 'end_rule' ->> 'ends_on')::date as ends_on) e
     where s.id = (p -> 'end_rule' ->> 'id')::uuid and s.status = 'active';
    if not found then
      raise exception 'rule_not_active' using errcode = 'P0001';
    end if;
    -- Under the teacher's and the rule's lock: nobody joins one of these lessons meanwhile.
    if p #>> '{end_rule,take}' is not null then
      perform public.refuse_shared_rule((p #>> '{end_rule,id}')::uuid, array(
        select (ch ->> 'id')::uuid from jsonb_array_elements(coalesce(p -> 'changes', '[]'::jsonb)) ch),
        p #>> '{end_rule,take}');
    end if;
  end if;

  for c in
    select * from jsonb_to_recordset(coalesce(p -> 'changes', '[]'::jsonb)) as x(
      id uuid, from_status public.lesson_status, to_status public.lesson_status,
      cancel_reason text, confirmed_at timestamptz, confirmed_by uuid,
      attendance public.attendance, chargeable boolean, students jsonb)
  loop
    update public.lessons l
       set status = c.to_status,
           cancel_reason = coalesce(c.cancel_reason, l.cancel_reason),
           confirmed_at = coalesce(c.confirmed_at, l.confirmed_at),
           confirmed_by = coalesce(c.confirmed_by, l.confirmed_by)
     where l.id = c.id and l.status = c.from_status;
    if not found then
      raise exception 'invalid_transition' using errcode = 'P0001', detail = c.id::text;
    end if;
    update public.lesson_students ls
       set attendance = coalesce(c.attendance, ls.attendance),
           chargeable = coalesce(c.chargeable, ls.chargeable)
     where ls.lesson_id = c.id;
    update public.lesson_students ls
       set attendance = coalesce(s.attendance, ls.attendance),
           chargeable = coalesce(s.chargeable, ls.chargeable)
      from jsonb_to_recordset(coalesce(c.students, '[]'::jsonb))
        as s(student_id uuid, attendance public.attendance, chargeable boolean)
     where ls.lesson_id = c.id and ls.student_id = s.student_id;
  end loop;

  if p ? 'new_rule' then
    insert into public.schedule_rules (id, teacher_id, duration_min, start_time_local, tz, byday,
                                       starts_on, ends_on, meeting_link, package,
                                       created_from_lead_id, subscription_id, first_rule_id,
                                       created_by)
    select r.id, r.teacher_id, r.duration_min, r.start_time_local, r.tz, r.byday, r.starts_on,
           r.ends_on, r.meeting_link, r.package, r.created_from_lead_id, r.subscription_id,
           r.first_rule_id, v_actor
    from jsonb_to_record(p -> 'new_rule') as r(
      id uuid, teacher_id uuid, duration_min smallint, start_time_local time, tz text,
      byday smallint[], starts_on date, ends_on date, meeting_link text,
      package public.package_size, created_from_lead_id uuid, subscription_id uuid,
      first_rule_id uuid);
    -- A place that does not count on the package stays so on the rule that replaces this one.
    insert into public.schedule_rule_students (rule_id, student_id, counted)
    select (p -> 'new_rule' ->> 'id')::uuid, s::uuid, coalesce(was.counted, true)
    from jsonb_array_elements_text(p -> 'new_rule' -> 'student_ids') as s
    left join public.schedule_rule_students was
      on was.rule_id = (p -> 'end_rule' ->> 'id')::uuid and was.student_id = s::uuid;
  end if;

  perform public.raise_teacher_clash(coalesce(p -> 'lessons', '[]'::jsonb));

  insert into public.lessons (id, rule_id, teacher_id, starts_at, ends_at, meeting_link,
                              override_reason, rescheduled_from_id, created_by, status,
                              confirmed_at, confirmed_by, stand_in_for)
  select x.id, x.rule_id, x.teacher_id, x.starts_at, x.ends_at, x.meeting_link,
         x.override_reason, x.rescheduled_from_id, v_actor,
         (case when k.id is null then 'scheduled' else 'confirmed' end)::public.lesson_status,
         k.confirmed_at, k.confirmed_by, x.stand_in_for
  from jsonb_to_recordset(coalesce(p -> 'lessons', '[]'::jsonb)) as x(
    id uuid, rule_id uuid, teacher_id uuid, starts_at timestamptz, ends_at timestamptz,
    meeting_link text, override_reason text, rescheduled_from_id uuid, keep_confirmed boolean,
    stand_in_for uuid)
  left join public.lessons k
    on x.keep_confirmed and k.id = x.rescheduled_from_id and k.starts_at = x.starts_at
   and k.status = 'rescheduled'
   and exists (select 1 from jsonb_array_elements(coalesce(p -> 'changes', '[]'::jsonb)) ch
                where (ch ->> 'id')::uuid = k.id and ch ->> 'from_status' = 'confirmed');
  insert into public.lesson_students (lesson_id, student_id)
  select x.id, s::uuid
  from jsonb_to_recordset(coalesce(p -> 'lessons', '[]'::jsonb)) as x(id uuid, student_ids jsonb)
  cross join lateral jsonb_array_elements_text(x.student_ids) as s;

  insert into public.messages (direction, phone_e164, guardian_id, lesson_id, template_key,
                               template_params, status, dedup_key, scheduled_for, created_by)
  select 'outbound', m.phone_e164, m.guardian_id, m.lesson_id, m.template_key,
         m.template_params, 'queued', m.dedup_key, now(), v_actor
  from jsonb_to_recordset(coalesce(p -> 'messages', '[]'::jsonb)) as m(
    phone_e164 text, guardian_id uuid, lesson_id uuid, template_key text,
    template_params jsonb, dedup_key text)
  on conflict (dedup_key) do nothing;

  if p ? 'audit' then
    insert into public.audit_log (actor_id, entity, entity_id, action, before, after)
    select v_actor, a.entity, a.entity_id, a.action, a.before, a.after
    from jsonb_to_record(p -> 'audit') as a(entity text, entity_id uuid, action text,
                                            before jsonb, after jsonb);
  end if;
end $$;

revoke execute on function public.apply_lesson_changes(jsonb) from public, anon, authenticated;
grant execute on function public.apply_lesson_changes(jsonb) to service_role;
