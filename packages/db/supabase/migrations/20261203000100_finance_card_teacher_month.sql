-- Finance card teacher cost on the payouts month rule, and what was paid of it (docs/65 DATA-1).
-- Why: the card booked each payable lesson in its Asia/Riyadh month while /admin/payouts counts
-- a teacher's lessons in the teacher's own month (R-PAY-02, payouts.plan monthWindow), so a
-- lesson near a month's edge fell in different months on the two pages. The card also named the
-- earned amount «payouts» with nothing to show what was paid of it.
-- What: finance_card_totals is re-created (CREATE OR REPLACE, same signature and row shape). A
-- payable lesson counts when its start, read on the teacher's wall clock, is inside the range
-- read on the Riyadh wall clock (the range's dates), and its month is the teacher's month.
-- New row kind:
--   paid     (month, 'EGP', '')  the paid_amount of the same lessons (record_teacher_payment),
--            so the card shows the earned cost (accrual, kept in the margin) and the cash paid
-- The other kinds are unchanged. No row of any table changes.
-- Reads: the start is pre-filtered one day around the window (every zone is within a day of
-- Riyadh), so lessons_time_idx still serves the read.
-- RLS / grants: security invoker; service role only, as before.
-- SQL test plan (e2e/tests/reporting/finance-card-teacher-month.sql.spec.ts): the teacher's
-- month decides the bucket, and paid rows sum the paid share of the range's payable lessons.
-- MANUAL ROLLBACK: re-run the function body of 20261125000100_finance_card_totals.sql.

create or replace function public.finance_card_totals(
  p_from timestamptz, p_to timestamptz, p_first date, p_last date
) returns table (kind text, month text, currency text, key text, amount numeric, n bigint)
  language sql stable set search_path = '' as $$
  with pay as (
    select to_char(p.paid_at at time zone 'Asia/Riyadh', 'YYYY-MM') as month,
           p.currency,
           coalesce(g.source::text, 'unknown') as key,
           case when p.kind = 'refund' then -p.amount else p.amount end as signed,
           case when p.currency <> 'SAR' then nullif(s.fx_rate, 0) end as quote
    from public.payments p
    left join public.subscriptions s on s.id = p.subscription_id
    left join public.students st on st.id = s.student_id
    left join public.guardians g on g.id = st.guardian_id
    where p.paid_at >= p_from and p.paid_at < p_to
  ),
  lessons as (
    select v.lesson_id, v.amount, v.paid_amount,
           to_char(v.starts_at at time zone t.tz, 'YYYY-MM') as month
    from public.v_teacher_payable_lessons v
    join public.teachers t on t.id = v.teacher_id
    where v.starts_at >= p_from - interval '1 day' and v.starts_at < p_to + interval '1 day'
      and (v.starts_at at time zone t.tz) >= (p_from at time zone 'Asia/Riyadh')
      and (v.starts_at at time zone t.tz) < (p_to at time zone 'Asia/Riyadh')
  ),
  shares as (
    select l.month, coalesce(g.source::text, 'unknown') as key,
           l.amount / count(*) over (partition by l.lesson_id) as amount
    from lessons l
    left join public.lesson_students ls on ls.lesson_id = l.lesson_id
    left join public.students st on st.id = ls.student_id
    left join public.guardians g on g.id = st.guardian_id
    where l.amount is not null
  )
  select 'payment', pay.month, case when quote is null then pay.currency else 'SAR' end,
         pay.key, sum(signed / coalesce(quote, 1)), count(*)
  from pay
  group by 2, 3, 4
  union all
  select 'cost', shares.month, 'EGP', shares.key, sum(shares.amount), count(*)
  from shares
  group by 2, 4
  union all
  select 'paid', lessons.month, 'EGP', '', sum(lessons.paid_amount), count(*)
  from lessons
  where lessons.paid_amount > 0
  group by 2
  union all
  select 'expense', to_char(e.month, 'YYYY-MM'), e.currency, e.category, sum(e.amount), count(*)
  from public.expenses e
  where not e.is_draft and e.month between p_first and p_last
  group by 2, 3, 4
  union all
  select 'unrated', '', '', '', 0::numeric, count(*)
  from lessons
  where lessons.amount is null
$$;
