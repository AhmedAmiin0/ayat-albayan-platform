-- One lock order for every write that touches a package's course (follow-up to 20261219000700):
-- the transaction advisory lock course:<subscription id> comes FIRST, before any row lock, so two
-- writes of one package wait on each other instead of locking rows in opposite orders.
--   Before: change_course took change_course:<sub>, so it never waited for create_booking's
--   course:<sub>; and change_course (package row via move_course_start, then its rules) against a
--   pause begin or resume (its rules, then the package row), or stop_course (package row, then the
--   pause row) against a pause (pause row, then the package row), could deadlock (40P01).
-- lock_courses(ids) takes course:<id> for each id in uuid order (the key create_booking already
-- takes since 20261106000501); lock_student_courses(student) takes them for every package of the
-- student that is not cancelled, because a pause works on the student and touches its newest
-- package. After the course locks each function keeps its own order: pause, student, rules,
-- package, then lock_teachers inside apply_lesson_changes.
-- Functions that touch a package's course, from their newest definition (every other line, the
-- search_path and the grants unchanged):
--   create_booking (20261219000700): already course:<sub> first; not replaced.
--   move_course_start (20261219000700): runs inside create_booking and change_course, under their
--     lock; not replaced.
--   change_course (20261219000700): lock_courses instead of change_course:<sub>.
--   stop_course, cancel_unused_package (20261219000400): lock_courses first.
--   course_pause_start, course_pause_begin, course_pause_set_until, course_pause_resume
--   (20261028000956): lock_student_courses first.
--   A renewal is a create_booking on the new package; generate_rule_lessons locks one rule only.
-- A package created for the student while a pause runs is not under the pause's locks; a booking
-- of it and that pause can still meet on the student row (Postgres aborts one, nothing is lost).
-- Changes no rows. SQL test plan: e2e/tests/teaching/course-lock-order.sql.spec.ts.
-- MANUAL ROLLBACK, one transaction: change_course from lines 292-386 of
--   20261219000700_course_start_back.sql; stop_course and cancel_unused_package from lines 25-213
--   of 20261219000400_never_run_rules_on_stop.sql; the four pause functions from lines 127-277 of
--   20261028000956_course_pause_rpcs.sql; then drop function public.lock_student_courses(uuid) and
--   public.lock_courses(uuid[]).

set local lock_timeout = '5s';

create or replace function public.lock_courses(p_subs uuid[]) returns void
  language plpgsql set search_path = '' as $$
declare
  v_sub uuid;
begin
  for v_sub in select distinct s from unnest(p_subs) s where s is not null order by s loop
    perform pg_advisory_xact_lock(hashtextextended('course:' || v_sub::text, 0));
  end loop;
end $$;

revoke execute on function public.lock_courses(uuid[]) from public, anon, authenticated;
grant execute on function public.lock_courses(uuid[]) to service_role;

create or replace function public.lock_student_courses(p_student uuid) returns void
  language sql set search_path = '' as $$
  select public.lock_courses(array(
    select s.id from public.subscriptions s
     where s.student_id = p_student and s.status <> 'cancelled'));
$$;

revoke execute on function public.lock_student_courses(uuid) from public, anon, authenticated;
grant execute on function public.lock_student_courses(uuid) to service_role;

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

create or replace function public.stop_course(p jsonb) returns jsonb
  language plpgsql set search_path = '' as $$
declare
  v_sub uuid := (p ->> 'subscription_id')::uuid;
  v_request uuid := (p ->> 'client_request_id')::uuid;
  v_actor uuid := (p ->> 'actor')::uuid;
  v_reason text := btrim(p ->> 'reason');
  v_owed numeric(12, 2) := (p ->> 'owed_amount')::numeric;
  v_choice text := p ->> 'owed_choice';
  v_at timestamptz := now();
  s public.subscriptions;
  v_plan jsonb;
  v_rules uuid[];
  v_pause uuid;
  v_from public.student_status;
  v_to public.student_status;
  v_after jsonb;
  v_used int;
begin
  if v_sub is null or v_request is null or v_actor is null or coalesce(v_reason, '') = '' then
    raise exception 'stop_course needs subscription_id, client_request_id, actor and reason' using errcode = '22023';
  end if;
  if v_owed < 0 then
    raise exception 'stop_course: owed_amount below 0' using errcode = '22023';
  end if;
  perform public.lock_courses(array[v_sub]);
  select * into s from public.subscriptions where id = v_sub for update;
  if s.id is null or s.student_id is distinct from (p ->> 'student_id')::uuid then
    raise exception 'subscription_not_found' using errcode = 'P0001';
  end if;
  if s.status = 'cancelled' then
    if s.stop_request_id is distinct from v_request then
      raise exception 'already_cancelled' using errcode = 'P0001';
    end if;
    -- A retry of the same stop asking another money decision (the sheet changed after an error) is refused:
    -- the stored decision stays the first one, so a refund or owe must never run against it.
    if v_owed is not null and coalesce(s.stop_owed_choice, 'legacy') <> 'legacy'
       and (s.stop_owed_amount is distinct from v_owed or s.stop_owed_choice is distinct from coalesce(v_choice, 'price')) then
      raise exception 'stop_mismatch' using errcode = 'P0001';
    end if;
    select a.after into v_after from public.audit_log a
     where a.entity = 'subscriptions' and a.entity_id = v_sub and a.action = 'cancel'
       and a.after ->> 'client_request_id' = v_request::text
     order by a.at desc limit 1;
    return v_after || jsonb_build_object('replayed', true, 'stopped_at', s.cancelled_at);
  end if;
  select cp.id into v_pause from public.course_pauses cp
   where cp.student_id = s.student_id and cp.resumed_at is null for update;
  v_plan := public.course_stop_plan(v_sub, v_at);
  select coalesce(array_agg(x::uuid order by x), '{}') into v_rules
    from jsonb_array_elements_text(v_plan -> 'rule_ids') x;
  perform 1 from public.schedule_rules r where r.id = any(v_rules) order by r.id for update;
  v_plan := public.course_stop_plan(v_sub, v_at); -- again under the locks
  if (v_plan ->> 'unattributed')::boolean then
    raise exception 'course_unattributed' using errcode = 'P0001';
  end if;

  update public.schedule_rules r
     set status = 'ended',
         ends_on = greatest(r.starts_on - 1, least(coalesce(r.ends_on, (v_at at time zone r.tz)::date),
                                               (v_at at time zone r.tz)::date))
   where r.id = any(v_rules);
  perform public.apply_lesson_changes(jsonb_build_object('actor', v_actor, 'changes', (
    select coalesce(jsonb_agg(jsonb_build_object('id', l ->> 'id', 'from_status', l ->> 'status',
             'to_status', 'cancelled_by_admin', 'cancel_reason', v_reason, 'chargeable', false)), '[]'::jsonb)
      from jsonb_array_elements(v_plan -> 'lessons') l)));
  if v_pause is not null then
    update public.course_pauses set resumed_at = v_at, resumed_by = v_actor, extended_days = 0 where id = v_pause;
    perform public.course_pause_audit(v_actor, 'course_pauses', v_pause, 'resume', jsonb_build_object(
      'after', jsonb_build_object('via', 'course_stop', 'days', 0, 'subscription_id', v_sub)));
  end if;

  -- The FIFO capacity freezes at what it used (under the package lock; an overrun stays the next one's).
  select least(b.lessons_used, s.lessons_total) into v_used
    from public.v_subscription_balance b where b.subscription_id = v_sub;
  update public.subscriptions
     set status = 'cancelled', cancel_kind = 'stopped', cancelled_at = v_at, cancelled_by = v_actor,
         cancel_reason = v_reason, stop_request_id = v_request, lessons_used_at_stop = coalesce(v_used, lessons_used_before),
         stop_owed_amount = v_owed,
         stop_owed_choice = case when v_owed is null then null else coalesce(v_choice, 'price') end
   where id = v_sub;

  -- «توقف» unless another package still runs (a later one, or an active one).
  select st.status into v_from from public.students st where st.id = s.student_id for update;
  v_to := v_from;
  if v_from <> 'churned' and not exists (
       select 1 from public.subscriptions o
        where o.student_id = s.student_id and o.id <> v_sub and o.status <> 'cancelled'
          and (o.status = 'active' or (o.starts_on, o.created_at, o.id) > (s.starts_on, s.created_at, s.id))) then
    v_to := 'churned';
    update public.students set status = v_to where id = s.student_id;
    perform public.course_pause_audit(v_actor, 'students', s.student_id, 'status_change', jsonb_build_object(
      'before', jsonb_build_object('status', v_from),
      'after', jsonb_build_object('status', v_to, 'from', v_from, 'reason', 'subscription_stopped',
                                  'subscription_id', v_sub)));
  end if;

  insert into public.audit_log (actor_id, entity, entity_id, action, before, after)
  select v_actor, 'schedule_rules', r, 'cancel', null,
         jsonb_build_object('via', 'course_stop', 'subscription_id', v_sub, 'reason', v_reason)
    from unnest(v_rules) r;
  v_after := jsonb_build_object(
    'status', 'cancelled', 'kind', 'stopped', 'reason', v_reason, 'client_request_id', v_request,
    'cancelled_lessons', (select coalesce(jsonb_agg(l -> 'id'), '[]'::jsonb) from jsonb_array_elements(v_plan -> 'lessons') l),
    'ended_rules', to_jsonb(v_rules), 'student_status', v_to, 'closed_pause', v_pause,
    'owed_amount', v_owed, 'owed_choice', case when v_owed is null then null else coalesce(v_choice, 'price') end);
  perform public.course_pause_audit(v_actor, 'subscriptions', v_sub, 'cancel', jsonb_build_object(
    'before', jsonb_build_object('status', s.status, 'cancelled_at', null), 'after', v_after));
  return v_after || jsonb_build_object('replayed', false, 'stopped_at', v_at);
end $$;
revoke execute on function public.stop_course(jsonb) from public, anon, authenticated;
grant execute on function public.stop_course(jsonb) to service_role;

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
              where rs.rule_id = any(v_rules) and rs.student_id <> s.student_id) then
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

create or replace function public.course_pause_begin(p jsonb) returns jsonb
  language plpgsql set search_path = '' as $$
declare
  v_actor uuid := (p ->> 'actor')::uuid;
  cp public.course_pauses;
  st public.students;
  sub public.subscriptions;
  v_window jsonb;
begin
  perform public.lock_student_courses((select c.student_id from public.course_pauses c
                                        where c.id = (p ->> 'pause_id')::uuid));
  select * into cp from public.course_pauses where id = (p ->> 'pause_id')::uuid for update;
  if cp.id is null then raise exception 'pause_not_found' using errcode = 'P0001'; end if;
  if cp.started_at is not null or cp.resumed_at is not null then
    return jsonb_build_object('id', cp.id, 'student_id', cp.student_id, 'started', false);
  end if;
  select * into st from public.students where id = cp.student_id for update;
  perform 1 from public.schedule_rules r where r.id = any(cp.rule_ids || cp.shared_rule_ids) order by r.id for update;
  select * into sub from public.subscriptions s where s.student_id = st.id and s.status <> 'cancelled'
   order by s.starts_on desc, s.created_at desc, s.id desc limit 1;
  update public.schedule_rules set status = 'paused' where id = any(cp.rule_ids) and status = 'active';
  update public.course_pauses set started_at = now(), subscription_id = sub.id, subscription_status_before = sub.status,
         student_status_before = st.status where id = cp.id;
  v_window := public.course_pause_window(cp.id);
  if sub.id is not null and sub.status <> 'paused' then
    update public.subscriptions set status = 'paused' where id = sub.id;
    perform public.course_pause_audit(v_actor, 'subscriptions', sub.id, 'update', jsonb_build_object(
      'before', jsonb_build_object('status', sub.status), 'after', jsonb_build_object('status', 'paused', 'via', 'course_pause')));
  end if;
  if st.status <> 'paused' then
    update public.students set status = 'paused' where id = st.id;
    perform public.course_pause_audit(v_actor, 'students', st.id, 'status_change', jsonb_build_object(
      'before', jsonb_build_object('status', st.status), 'after', jsonb_build_object('status', 'paused', 'via', 'course_pause')));
  end if;
  perform public.course_pause_audit(v_actor, 'course_pauses', cp.id, 'begin', jsonb_build_object('after', v_window));
  return jsonb_build_object('id', cp.id, 'student_id', cp.student_id, 'started', true) || v_window;
end $$;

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

create or replace function public.course_pause_set_until(p jsonb) returns jsonb
  language plpgsql set search_path = '' as $$
declare
  v_actor uuid := (p ->> 'actor')::uuid;
  v_until date := (p ->> 'until_date')::date;
  cp public.course_pauses;
  v_restore jsonb := '{}';
  v_window jsonb;
begin
  perform public.lock_student_courses((select c.student_id from public.course_pauses c
                                        where c.id = (p ->> 'pause_id')::uuid));
  select * into cp from public.course_pauses where id = (p ->> 'pause_id')::uuid for update;
  if cp.id is null or cp.resumed_at is not null then raise exception 'pause_not_open' using errcode = 'P0001'; end if;
  perform 1 from public.schedule_rules r where r.id = any(cp.rule_ids || cp.shared_rule_ids) order by r.id for update;
  if v_until < greatest(cp.from_date, (now() at time zone 'Asia/Riyadh')::date) then
    raise exception 'invalid_range' using errcode = 'P0001';
  end if;
  update public.course_pauses set until_date = v_until where id = cp.id;
  if v_until is not null then
    v_restore := public.course_pause_restore(cp.id, ((v_until + 1)::timestamp at time zone 'Asia/Riyadh'));
  end if;
  v_window := public.course_pause_window(cp.id);
  perform public.course_pause_audit(v_actor, 'course_pauses', cp.id, 'update', jsonb_build_object(
    'before', jsonb_build_object('until', cp.until_date),
    'after', jsonb_build_object('until', v_until) || v_window || v_restore));
  return jsonb_build_object('id', cp.id, 'student_id', cp.student_id) || v_window || v_restore;
end $$;

create or replace function public.course_pause_resume(p jsonb) returns jsonb
  language plpgsql set search_path = '' as $$
declare
  v_actor uuid := (p ->> 'actor')::uuid;
  cp public.course_pauses;
  v_on date;
  v_days int;
  v_restore jsonb;
  v_rules uuid[];
begin
  perform public.lock_student_courses((select c.student_id from public.course_pauses c
                                        where c.id = (p ->> 'pause_id')::uuid));
  select * into cp from public.course_pauses where id = (p ->> 'pause_id')::uuid for update;
  if cp.id is null then raise exception 'pause_not_found' using errcode = 'P0001'; end if;
  if cp.resumed_at is not null then
    return jsonb_build_object('id', cp.id, 'student_id', cp.student_id, 'resumed', false, 'days', cp.extended_days);
  end if;
  perform 1 from public.schedule_rules r where r.id = any(cp.rule_ids || cp.shared_rule_ids) order by r.id for update;
  v_on := least(coalesce((p ->> 'on')::date, (now() at time zone 'Asia/Riyadh')::date), cp.until_date + 1);
  v_days := greatest(0, v_on - cp.from_date);
  v_restore := public.course_pause_restore(cp.id, (v_on::timestamp at time zone 'Asia/Riyadh'));
  with back as (
    update public.schedule_rules r set status = 'active',
           ends_on = r.ends_on + greatest(0, v_on - greatest(cp.from_date, r.starts_on))
     where r.id = any(cp.rule_ids) and r.status in ('paused', 'active')
    returning r.id
  ) select coalesce(array_agg(id), '{}') into v_rules from back;
  update public.subscriptions s
     set renews_on = s.renews_on + greatest(0, v_on - greatest(cp.from_date, s.starts_on)),
         status = case when s.status <> 'paused' then s.status
                       when cp.subscription_status_before = 'trial' then 'trial' else 'unpaid' end
   where s.id = cp.subscription_id and s.status <> 'cancelled';
  update public.students set status = cp.student_status_before where id = cp.student_id and status = 'paused';
  update public.course_pauses set resumed_at = now(), resumed_by = v_actor, extended_days = v_days where id = cp.id;
  perform public.course_pause_audit(v_actor, 'course_pauses', cp.id, 'resume', jsonb_build_object('after',
    jsonb_build_object('on', v_on, 'days', v_days, 'rule_ids', to_jsonb(v_rules)) || v_restore));
  if cp.student_status_before <> 'paused' then
    perform public.course_pause_audit(v_actor, 'students', cp.student_id, 'status_change', jsonb_build_object(
      'before', jsonb_build_object('status', 'paused'),
      'after', jsonb_build_object('status', cp.student_status_before, 'via', 'course_resume')));
  end if;
  return jsonb_build_object('id', cp.id, 'student_id', cp.student_id, 'resumed', true, 'on', v_on, 'days', v_days,
                            'rule_ids', to_jsonb(v_rules)) || v_restore;
end $$;

revoke execute on function public.course_pause_begin(jsonb) from public, anon, authenticated;
revoke execute on function public.course_pause_start(jsonb) from public, anon, authenticated;
revoke execute on function public.course_pause_set_until(jsonb) from public, anon, authenticated;
revoke execute on function public.course_pause_resume(jsonb) from public, anon, authenticated;
grant execute on function public.course_pause_begin(jsonb) to service_role;
grant execute on function public.course_pause_start(jsonb) to service_role;
grant execute on function public.course_pause_set_until(jsonb) to service_role;
grant execute on function public.course_pause_resume(jsonb) to service_role;
