-- Follow-up to 20261129000100 (cancel_unused_package), three races and refusals left open.
-- Why: (1) course_pause_start locks the student and the rules, then inserts its pause row; a cancel that
-- checked for open pauses before waiting on those rule locks ended the rule after the pause committed, and
-- a later resume set pause-window lessons back to scheduled on a cancelled package. (2) A rule can be
-- 'paused' with no open pause (two packages of one student, the pause closed by stop_course of the first);
-- the guard refuses it, the function never ended it, so the cancel answered has_lessons forever.
-- (3) chargeIn reads 'no payment' and updates the currency in a second round trip: a payment recorded in
-- between stayed on a package that became SAR and dropped out of 'paid'.
-- What: cancel_unused_package is re-created (CREATE OR REPLACE) with the open-pause check repeated right
-- after the rule locks (same 'has_lessons: subscription %', 23514) and with active and paused rules taken
-- (a paused rule that reaches that point has no open pause: the check before it refused the rest).
-- An open pause takes lessons by student, not by rule, so it can hold lessons of a rule it does not
-- list (a rule booked after the pause was made, or one left 'paused'): the cancel drops those
-- course_pause_lessons rows, otherwise a resume set them back to scheduled on the cancelled package.
-- subscription_cancel_guard is untouched. New trigger subscriptions_currency_unpaid: changing currency of
-- a package that has a payment raises 'package_not_unpaid' (P0001). payments_refuse_cancelled takes the
-- package row FOR SHARE on insert, which conflicts with the row lock of the update, so the update waits
-- for a concurrent payment and then sees it (READ COMMITTED, the trigger query takes a fresh snapshot).
-- Only chargeIn changes subscriptions.currency (no SQL function, import or other route does).
-- RLS / grants: no table change; both functions are revoked from public, anon, authenticated; the cancel
-- function stays executable by service_role only.
-- SQL test plan (e2e/tests/finance/package-cancel-booked.sql.spec.ts, package-currency.sql.spec.ts): a paused
-- rule with no pause cancels with its lessons; a payment makes a currency change raise, none lets it pass.
-- No data is changed.
-- MANUAL ROLLBACK: re-create cancel_unused_package from 20261129000100, then
-- drop trigger subscriptions_currency_unpaid on public.subscriptions;
-- drop function public.subscriptions_currency_unpaid();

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

create or replace function public.subscriptions_currency_unpaid() returns trigger
  language plpgsql set search_path = '' as $$
begin
  if old.currency is distinct from new.currency
     and exists (select 1 from public.payments p where p.subscription_id = new.id) then
    raise exception 'package_not_unpaid' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke execute on function public.subscriptions_currency_unpaid() from public, anon, authenticated;

drop trigger if exists subscriptions_currency_unpaid on public.subscriptions;
create trigger subscriptions_currency_unpaid before update of currency on public.subscriptions
  for each row execute function public.subscriptions_currency_unpaid();
