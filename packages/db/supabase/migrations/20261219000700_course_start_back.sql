-- A first lesson before its package's start moves that start back (docs/75 call 1) INSIDE the
-- booking's transaction: create_booking (latest: 20261123000200) and change_course (latest:
-- 20261030000991) take an optional starts_back {subscription_id, from, to, tz} and call
-- move_course_start, so a refusal later in the write (invoice, course_exists, teacher_clash,
-- course_changed) rolls the start back with it. Every other line of both functions is unchanged.
-- move_course_start locks the package row and compare-and-sets starts_on from `from` to `to`
-- (start_date_changed when another write moved it first). It refuses with
-- starts_before_subscription (P0001) when the day has passed in the course zone (tz), is before
-- the Riyadh day the package was recorded (the assistant's commission, migration 942), a lesson of
-- the package counted (v_subscription_balance.lessons_used, used-before included), or the student
-- has a lesson v_package_lessons would count in [to, from) (its predicate, in the student's zone:
-- the view counts from the earliest start). The audit row names its cause and request id.
-- The package row lock comes before lock_teachers, the order the other package writers take.
-- RLS / grants: security invoker, service role only, as before; search_path stays empty.
-- SQL test plan (e2e/tests/teaching/course-start-back.sql.spec.ts): the move and its audit row,
--   a failure after the move rolls it back, a stale `from`, a counted lesson, change_course, and
--   two racing bookings of one package: the loser's start never lands.
-- MANUAL ROLLBACK: re-run create_booking from 20261123000200 and change_course from
--   20261030000991, then drop function public.move_course_start(jsonb, uuid). Idempotent.

set local lock_timeout = '5s';

create or replace function public.move_course_start(p_move jsonb, p_actor uuid) returns void
  language plpgsql set search_path = '' as $$
declare
  v_sub uuid := (p_move ->> 'subscription_id')::uuid;
  v_from date := (p_move ->> 'from')::date;
  v_to date := (p_move ->> 'to')::date;
  v_tz text := p_move ->> 'tz';
  v_row public.subscriptions;
begin
  if v_sub is null or v_from is null or v_to is null or v_tz is null then
    raise exception 'starts_back needs subscription_id, from, to and tz' using errcode = '22023';
  end if;
  select * into v_row from public.subscriptions where id = v_sub for update;
  -- Already on or before the first lesson (an earlier move, an admin edit): nothing to move.
  if found and v_row.starts_on <= v_to then
    return;
  end if;
  if not found or v_row.starts_on <> v_from or v_row.status = 'cancelled' then
    raise exception 'start_date_changed' using errcode = 'P0001';
  end if;
  if v_to < (now() at time zone v_tz)::date
     or v_to < (v_row.created_at at time zone 'Asia/Riyadh')::date
     or coalesce((select b.lessons_used from public.v_subscription_balance b
                   where b.subscription_id = v_sub), 0) > 0
     or exists (
       select 1
       from public.lesson_students ls
       join public.lessons l on l.id = ls.lesson_id
       join public.students st on st.id = ls.student_id
       left join public.schedule_rules r on r.id = l.rule_id
       where ls.student_id = v_row.student_id
         and ls.chargeable
         and (l.status in ('completed', 'late', 'no_show', 'excused')
              or public.lesson_ended_open(l.status, l.ends_at))
         and r.package is distinct from 'trial'
         and l.makeup_of_id is null
         and not l.instant
         and (l.starts_at at time zone st.tz)::date >= v_to
         and (l.starts_at at time zone st.tz)::date < v_from) then
    raise exception 'starts_before_subscription' using errcode = 'P0001';
  end if;
  update public.subscriptions set starts_on = v_to where id = v_sub;
  insert into public.audit_log (actor_id, entity, entity_id, action, before, after)
    values (p_actor, 'subscriptions', v_sub, 'update',
      jsonb_build_object('starts_on', v_from),
      jsonb_build_object('starts_on', v_to, 'cause', p_move ->> 'cause',
                         'client_request_id', p_move -> 'client_request_id'));
end $$;

revoke execute on function public.move_course_start(jsonb, uuid) from public, anon, authenticated;
grant execute on function public.move_course_start(jsonb, uuid) to service_role;

create or replace function public.create_booking(p_booking jsonb, p_actor uuid)
  returns jsonb language plpgsql set search_path = '' as $$
declare
  v_lead uuid := (p_booking #>> '{lead,id}')::uuid;
  v_request uuid := (p_booking #>> '{rule,client_request_id}')::uuid;
  v_makeup uuid := (p_booking ->> 'makeup_of')::uuid;
  v_sub uuid := (p_booking #>> '{rule,subscription_id}')::uuid;
  v_guardian uuid;
  v_student uuid;
  v_students uuid[];
  v_rule uuid;
  v_teacher uuid;
  v_lessons jsonb;
  v_first uuid;
  v_sibling jsonb;
  v_sibling_rule uuid;
  v_sibling_lessons jsonb;
  v_rule_ids uuid[];
  v_count int;
begin
  if v_request is not null then
    select id into v_rule from public.schedule_rules where client_request_id = v_request;
    if v_rule is not null then
      return public.booking_result(v_rule);
    end if;
  end if;

  -- One course per package: serialise its bookings, then replay or refuse (migration 20261106000501).
  if v_sub is not null then
    perform pg_advisory_xact_lock(hashtextextended('course:' || v_sub::text, 0));
    select id into v_rule from public.schedule_rules where client_request_id = v_request;
    if v_rule is not null then
      return public.booking_result(v_rule);
    end if;
    if exists (select 1 from public.schedule_rules where subscription_id = v_sub) then
      raise exception 'course_exists' using errcode = 'P0001';
    end if;
  end if;

  -- The package's start moves back to the first lesson with this booking (migration 20261219000700).
  if jsonb_typeof(p_booking -> 'starts_back') = 'object' then
    if v_sub is null or (p_booking #>> '{starts_back,subscription_id}')::uuid is distinct from v_sub then
      raise exception 'starts_back needs the booked rule.subscription_id' using errcode = '22023';
    end if;
    perform public.move_course_start(p_booking -> 'starts_back'
      || jsonb_build_object('cause', 'booking', 'client_request_id', v_request), p_actor);
  end if;

  select coalesce(array_agg(x::uuid), '{}') into v_students
    from jsonb_array_elements_text(coalesce(p_booking -> 'student_ids', '[]')) x;

  if v_makeup is not null and not exists (
    select 1 from public.lessons l
      join public.lesson_students ls on ls.lesson_id = l.id
      where l.id = v_makeup and ls.student_id = v_students[1] and ls.chargeable
        and l.status in ('no_show', 'excused')
  ) then
    raise exception 'makeup_not_eligible' using errcode = 'P0001';
  end if;
  -- One active makeup per missed lesson AND student: A and B of a group lesson each get theirs.
  if v_makeup is not null and exists (
    select 1 from public.lessons l where l.makeup_of_id = v_makeup
      and l.makeup_student_id = v_students[1]
      and l.status not in ('cancelled_by_teacher', 'cancelled_by_admin', 'rescheduled')
  ) then
    raise exception 'duplicate key value violates unique index "lessons_makeup_of_key"'
      using errcode = '23505';
  end if;
  if jsonb_typeof(p_booking -> 'invoice') = 'object' and v_request is null then
    raise exception 'invoice needs rule.client_request_id' using errcode = '22023';
  end if;

  -- One teacher slot at a time (migration 20261123000200): the API's clash read is not a lock.
  perform public.lock_teachers(array[(p_booking #>> '{rule,teacher_id}')::uuid]);
  if v_request is not null then
    select id into v_rule from public.schedule_rules where client_request_id = v_request;
    if v_rule is not null then
      return public.booking_result(v_rule);
    end if;
  end if;
  perform public.raise_teacher_clash((
    select coalesce(jsonb_agg(o || jsonb_build_object('teacher_id', p_booking #> '{rule,teacher_id}')),
                    '[]'::jsonb)
    from jsonb_array_elements(coalesce(p_booking -> 'lessons', '[]'::jsonb)
      || coalesce((select jsonb_agg(sl) from jsonb_array_elements(coalesce(p_booking -> 'siblings', '[]')) sb
                     cross join jsonb_array_elements(coalesce(sb -> 'lessons', '[]')) sl), '[]'::jsonb)) o));

  if jsonb_typeof(p_booking -> 'new_student') = 'object' then
    insert into public.guardians (name, phone_e164, country, tz, source, notes, created_by)
      select g.name, g.phone_e164, g.country, g.tz, g.source, g.notes, p_actor
      from jsonb_populate_record(null::public.guardians, p_booking -> 'new_guardian') g
      on conflict (phone_e164) do nothing
      returning id into v_guardian;
    if v_guardian is null then
      select id into v_guardian from public.guardians
        where phone_e164 = (p_booking #>> '{new_guardian,phone_e164}');
    end if;
    insert into public.students (guardian_id, name, name_normalized, age, gender, program, level,
        memorized, goal, riwaya, tz, status, teacher_id, teacher_gender_pref,
        meeting_link_override, notes, contact_is_self, created_by)
      select v_guardian, s.name, s.name_normalized, s.age, s.gender, coalesce(s.program, 'quran'),
        s.level, s.memorized, s.goal, s.riwaya, s.tz, coalesce(s.status, 'trial'),
        (p_booking #>> '{rule,teacher_id}')::uuid, s.teacher_gender_pref,
        s.meeting_link_override, s.notes, coalesce(s.contact_is_self, false), p_actor
      from jsonb_populate_record(null::public.students, p_booking -> 'new_student') s
      returning id into v_student;
    v_students := v_students || v_student;
  end if;

  insert into public.schedule_rules (teacher_id, duration_min, start_time_local, tz, byday,
      starts_on, ends_on, meeting_link, package, created_from_lead_id, client_request_id,
      subscription_id, created_by)
    select r.teacher_id, r.duration_min, r.start_time_local, r.tz, r.byday, r.starts_on,
      r.ends_on, r.meeting_link, r.package, v_lead, v_request, r.subscription_id, p_actor
    from jsonb_populate_record(null::public.schedule_rules, p_booking -> 'rule') r
    returning id, teacher_id into v_rule, v_teacher;
  insert into public.schedule_rule_students (rule_id, student_id)
    select v_rule, s from unnest(v_students) s;

  with ins as (
    insert into public.lessons (rule_id, teacher_id, starts_at, ends_at, meeting_link,
        override_reason, created_by)
      select v_rule, v_teacher, o.starts_at, o.ends_at, o.meeting_link, o.override_reason, p_actor
      from jsonb_to_recordset(p_booking -> 'lessons')
        as o(starts_at timestamptz, ends_at timestamptz, meeting_link text, override_reason text)
      on conflict do nothing
      returning id, starts_at
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', id) order by starts_at), '[]'::jsonb)
    into v_lessons from ins;
  if jsonb_array_length(v_lessons) = 0 then
    raise exception 'booking has no lessons' using errcode = '22023';
  end if;
  v_first := (v_lessons #>> '{0,id}')::uuid;
  -- Tagged after the insert: `on conflict do nothing` above would swallow lessons_makeup_of_key.
  if v_makeup is not null then
    update public.lessons set makeup_of_id = v_makeup, makeup_student_id = v_students[1]
      where id = v_first;
  end if;
  insert into public.lesson_students (lesson_id, student_id)
    select (l ->> 'id')::uuid, s from jsonb_array_elements(v_lessons) l cross join unnest(v_students) s;
  v_rule_ids := array[v_rule];
  v_count := jsonb_array_length(v_lessons);

  -- The other times of the same booking: one rule per distinct time, tied to the first rule.
  for v_sibling in select * from jsonb_array_elements(coalesce(p_booking -> 'siblings', '[]')) loop
    insert into public.schedule_rules (teacher_id, duration_min, start_time_local, tz, byday,
        starts_on, ends_on, meeting_link, package, created_from_lead_id, first_rule_id,
        subscription_id, created_by)
      select v_teacher, r.duration_min, r.start_time_local, r.tz, r.byday, r.starts_on,
        r.ends_on, r.meeting_link, r.package, v_lead, v_rule, r.subscription_id, p_actor
      from jsonb_populate_record(null::public.schedule_rules, v_sibling -> 'rule') r
      returning id into v_sibling_rule;
    insert into public.schedule_rule_students (rule_id, student_id)
      select v_sibling_rule, s from unnest(v_students) s;
    with ins as (
      insert into public.lessons (rule_id, teacher_id, starts_at, ends_at, meeting_link,
          override_reason, created_by)
        select v_sibling_rule, v_teacher, o.starts_at, o.ends_at, o.meeting_link,
          o.override_reason, p_actor
        from jsonb_to_recordset(coalesce(v_sibling -> 'lessons', '[]'))
          as o(starts_at timestamptz, ends_at timestamptz, meeting_link text, override_reason text)
        on conflict do nothing
        returning id
    )
    select coalesce(jsonb_agg(jsonb_build_object('id', id)), '[]'::jsonb) into v_sibling_lessons
      from ins;
    insert into public.lesson_students (lesson_id, student_id)
      select (l ->> 'id')::uuid, s
      from jsonb_array_elements(v_sibling_lessons) l cross join unnest(v_students) s;
    v_rule_ids := v_rule_ids || v_sibling_rule;
    v_count := v_count + jsonb_array_length(v_sibling_lessons);
  end loop;

  update public.students set teacher_id = v_teacher
    where id = any(v_students) and teacher_id is null;

  if v_lead is not null then
    update public.leads set status = (p_booking #>> '{lead,to}')::public.lead_status
      where id = v_lead and p_booking #>> '{lead,to}' is not null
        and status::text = p_booking #>> '{lead,from}';
    update public.leads set converted_guardian_id = coalesce(v_guardian,
        (select guardian_id from public.students where id = v_students[1]))
      where id = v_lead and converted_guardian_id is null;
  end if;

  if jsonb_typeof(p_booking -> 'invoice') = 'object' then
    insert into public.invoices (rule_id, kind, storage_path, mime, size_bytes, source,
        message_id, client_request_id, created_by)
      select v_rule, i.kind, i.path, i.mime, i.size_bytes, i.source, i.message_id, v_request,
        p_actor
      from jsonb_to_record(p_booking -> 'invoice') as i(
        kind public.booking_kind, path text, mime text, size_bytes int, source text,
        message_id uuid);
  end if;

  insert into public.messages (direction, phone_e164, lead_id, guardian_id, lesson_id,
      template_key, template_params, dedup_key, scheduled_for, created_by)
    select 'outbound', m.phone_e164, v_lead, g.id, v_first, m.template_key, m.template_params,
      'booking_confirmation:' || v_first || ':' || g.id, now(), p_actor
    from jsonb_to_recordset(coalesce(p_booking -> 'messages', '[]'))
      as m(guardian_id uuid, phone_e164 text, template_key text, template_params jsonb)
    cross join lateral (select coalesce(m.guardian_id, v_guardian) as id) g
    on conflict (dedup_key) do nothing;

  insert into public.audit_log (actor_id, entity, entity_id, action, after)
    values (p_actor, 'schedule_rules', v_rule, 'book',
      coalesce(p_booking #> '{audit,after}', '{}'::jsonb)
        || jsonb_build_object('student_ids', to_jsonb(v_students),
                              'lessons', v_count, 'rule_ids', to_jsonb(v_rule_ids)));

  return public.booking_result(v_rule);
end $$;

revoke execute on function public.create_booking(jsonb, uuid) from public, anon, authenticated;
grant execute on function public.create_booking(jsonb, uuid) to service_role;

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
  perform pg_advisory_xact_lock(hashtextextended('change_course:' || v_sub::text, 0));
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
