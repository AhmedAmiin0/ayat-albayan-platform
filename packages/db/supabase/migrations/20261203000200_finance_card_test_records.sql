-- Finance card totals without test students (docs/65 DATA-6).
-- Why: a student flagged as a test record (students.is_test, migration 20261117140100) is not a
-- customer, yet its payments counted as revenue and its lesson shares as teacher cost on the
-- dashboard finance card, the finance page and the source table.
-- What: finance_card_totals is re-created (CREATE OR REPLACE, same signature and row shape) with
-- two filters:
--   payment  a payment of a test student's package is left out;
--   cost     a test student's share of a lesson is left out. The share is divided before that
--            filter (a window runs after WHERE), so it is still the lesson amount over all its
--            students and a real student's share of a mixed lesson is unchanged.
-- Unchanged: paid (cash the teacher received is real whoever sat in the lesson), expense and
-- unrated. Teachers and meetings carry no test flag, so they stay in. No row of any table changes.
-- RLS / grants: security invoker; service role only, as before.
-- SQL test plan (e2e/tests/reporting/finance-card-test-records.sql.spec.ts): a test student's
-- payment and cost share leave the rows, a real one on the same lesson stays.
-- MANUAL ROLLBACK: re-run the function body of 20261203000100_finance_card_teacher_month.sql.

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
      and not coalesce(st.is_test, false)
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
  all_shares as (
    select l.month, coalesce(g.source::text, 'unknown') as key,
           l.amount / count(*) over (partition by l.lesson_id) as amount,
           coalesce(st.is_test, false) as is_test
    from lessons l
    left join public.lesson_students ls on ls.lesson_id = l.lesson_id
    left join public.students st on st.id = ls.student_id
    left join public.guardians g on g.id = st.guardian_id
    where l.amount is not null
  ),
  shares as (
    select a.month, a.key, a.amount from all_shares a where not a.is_test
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
