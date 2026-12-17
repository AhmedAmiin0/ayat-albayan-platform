-- A rule that never ran ends the day before it starts on a stop or a cancel too (follow-up to
-- 20261219000300, docs/10 §11 «Ending a rule»). That migration stores ends_on = starts_on - 1 on
-- end_rule for a rule ended before its first day, and the course readers skip such a rule; but
-- stop_course and cancel_unused_package still stored greatest(starts_on, …), so a rule stopped or
-- cancelled before its first day kept that day as held, and max(ends_on) read it as the course end.
--   stop_course (latest: 20261106000100) and cancel_unused_package (latest: 20261130000100) now
--   store greatest(r.starts_on - 1, least(coalesce(r.ends_on, today), today)): a rule that has
--   started gets the same ends_on as before, one starting after today starts_on - 1. Every other
--   line of both functions (money amounts, locks, audit), search_path and grants stay the same.
-- No backfill, as in 20261219000300: only new stops and cancels change; a rule stopped or
-- cancelled before its first day earlier keeps ends_on = starts_on. Idempotent: create or replace.
-- SQL test plan: e2e/tests/teaching/course-stop-rules.sql.spec.ts and
-- e2e/tests/finance/package-cancel-booked.sql.spec.ts: a rule starting days ahead, stopped or
-- cancelled, is ended with ends_on = starts_on - 1.
-- MANUAL ROLLBACK, one transaction, the previous function bodies first and before any rollback of
-- 20261219000300 (its old check refuses the starts_on - 1 rows; its own rollback resets them):
--   begin;
--   stop_course: run lines 48-158 of 20261106000100_stop_owed_amount.sql (create to grant);
--   cancel_unused_package: run lines 29-105 of 20261130000100_package_cancel_follow_up.sql
--     (create to grant, not its trigger);
--   commit;

set local lock_timeout = '5s';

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
