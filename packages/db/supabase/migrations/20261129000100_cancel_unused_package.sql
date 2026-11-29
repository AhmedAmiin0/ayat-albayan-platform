-- Replace a package made by mistake (AB-1092, 2026-11-29). The unused cancel (migration 934/991) refused
-- a package with an active rule or a booked lesson (has_lessons), so a sales user's unpaid package with
-- its 8 lessons already booked could be removed only by stopping the course, which churns the student.
--
-- cancel_unused_package(p) cancels such a package and the schedule it holds in ONE transaction:
--   1. the package row is locked, its active rules (schedule_rules.subscription_id) are locked by id;
--   2. the rules end today (their local day), their open future lessons (scheduled / confirmed, starting
--      from now) become cancelled_by_admin, not chargeable, through apply_lesson_changes;
--   3. the package becomes cancelled / cancel_kind 'unused'. subscription_cancel_guard (991) still runs
--      on that update and re-checks payments, held or counted lessons and a later commission: any of them
--      raises (23514), so the whole function rolls back and a half-cancelled package never exists.
-- A lesson already held, a past lesson not reported, a rule that also carries another student
-- (course_unattributed) or lessons the FIFO counted therefore still refuse the cancel.
-- The student's status is never written here: the stop's churn does not apply to a mistaken package.
-- p: subscription_id, student_id (optional check), actor, reason (optional).
-- RLS / grants: service role only (the admin and sales cancel routes guard the caller).
-- SQL test plan (e2e/tests/finance/package-cancel-booked.sql.spec.ts): an unpaid package with 8 booked
-- lessons and an active rule cancels with its lessons and rule; a payment, a held lesson or a later
-- commission raises and leaves rule, lessons and package untouched; the student is not churned.
-- MANUAL ROLLBACK (after the code rollback): drop function public.cancel_unused_package(jsonb);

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

  select coalesce(array_agg(r.id order by r.id), '{}') into v_rules
    from public.schedule_rules r where r.subscription_id = v_sub and r.status = 'active';
  perform 1 from public.schedule_rules r where r.id = any(v_rules) order by r.id for update;
  if exists (select 1 from public.schedule_rule_students rs
              where rs.rule_id = any(v_rules) and rs.student_id <> s.student_id) then
    raise exception 'course_unattributed' using errcode = 'P0001';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'status', l.status) order by l.id), '[]'::jsonb)
    into v_lessons
    from public.lessons l join public.schedule_rules r on r.id = l.rule_id
   where r.subscription_id = v_sub and l.status in ('scheduled', 'confirmed') and l.starts_at >= v_at;

  update public.schedule_rules r
     set status = 'ended',
         ends_on = greatest(r.starts_on, least(coalesce(r.ends_on, (v_at at time zone r.tz)::date),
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
