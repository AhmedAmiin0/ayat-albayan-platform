-- The teacher's pay for a group lesson. A rule may carry its own pay (schedule_rules.pay_fixed_minor
-- for the lesson, or pay_head_minor for each child on it, in hundredths); then it wins over the
-- teacher's rate for the length. rule_pay_for gives that amount, null when the rule has none.
-- sync_teacher_earning (20261005000200) asks it first; every other line is the older text, so the
-- amount is written at the first outcome that pays and kept while the length and the teacher stay
-- the same: a child who leaves later does not change a lesson already taught.
-- So a lesson paid per child gets its children before its outcome: with nobody on it, it pays 0.
-- Unit twin: planEarningSync in @ab/money.
-- SQL test: e2e/tests/teaching/seat-lessons/seat-teacher-pay.sql.spec.ts
-- MANUAL ROLLBACK, before the one of 800: re-run sync_teacher_earning from 20261005000200_teacher_pay_rule.sql, then drop
--   function public.rule_pay_for(uuid, uuid).

create or replace function public.rule_pay_for(p_rule uuid, p_lesson uuid) returns numeric
  language sql stable set search_path = '' as $$
  select round(coalesce(r.pay_fixed_minor::numeric, r.pay_head_minor * (
           select count(*) from public.lesson_students ls where ls.lesson_id = p_lesson)) / 100, 2)
    from public.schedule_rules r where r.id = p_rule
$$;
revoke execute on function public.rule_pay_for(uuid, uuid) from public, anon, authenticated;
grant execute on function public.rule_pay_for(uuid, uuid) to service_role;

create or replace function public.sync_teacher_earning(p_lesson uuid) returns void
  language plpgsql security definer set search_path = '' as $$
declare
  l record;
  e record;
  v_minutes int;
  v_rate numeric;
begin
  select id, teacher_id, status, starts_at, ends_at, rule_id into l from public.lessons where id = p_lesson;
  if not found then
    return; -- deleted: its unpaid earning went with it (on delete cascade)
  end if;
  select * into e from public.teacher_session_earnings where lesson_id = p_lesson for update;

  v_minutes := round(extract(epoch from (l.ends_at - l.starts_at)) / 60)::int;
  if public.lesson_counts_for_pay(l.status, l.rule_id) and v_minutes > 0 then
    if e.id is not null and e.minutes = v_minutes and e.teacher_id = l.teacher_id then
      v_rate := e.rate;
    else
      select coalesce(public.rule_pay_for(l.rule_id, l.id),
                      public.teacher_rate_for(v_minutes, t.rate_30, t.rate_45, t.rate_60, t.rate_90))
        into v_rate from public.teachers t where t.id = l.teacher_id;
    end if;
  end if;

  if v_rate is not null then
    if e.id is null then
      insert into public.teacher_session_earnings (lesson_id, teacher_id, starts_at, minutes, rate, amount)
      values (l.id, l.teacher_id, l.starts_at, v_minutes, v_rate, v_rate);
    elsif e.status <> 'paid' then
      update public.teacher_session_earnings
         set teacher_id = l.teacher_id, starts_at = l.starts_at, minutes = v_minutes,
             rate = v_rate, amount = v_rate, status = public.earning_status(e.paid_amount, v_rate)
       where id = e.id;
    end if;
  elsif e.id is not null then
    if e.paid_amount = 0 then
      delete from public.teacher_session_earnings where id = e.id;
    elsif e.status <> 'paid' or e.amount <> e.paid_amount then
      update public.teacher_session_earnings set amount = e.paid_amount, status = 'paid' where id = e.id;
    end if;
  end if;
end $$;
