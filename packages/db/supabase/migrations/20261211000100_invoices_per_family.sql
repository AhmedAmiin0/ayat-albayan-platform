-- Group lessons of several families (R-STU-04, R-PAY-03): each family pays for its own child, so
-- a package booking keeps one receipt per family. create_booking still stores the first family's
-- receipt with guardian_id null; the API adds one row per other family with its guardian_id.
-- Restrict, not set null: null means the first family, so nulling a deleted guardian's row would
-- re-attribute the receipt (and collide with the first family's row under the unique index).

set local lock_timeout = '5s';

alter table public.invoices
  add column guardian_id uuid references public.guardians (id) on delete restrict;

alter table public.invoices drop constraint invoices_client_request_id_key;
create unique index invoices_request_family_key
  on public.invoices (client_request_id, guardian_id) nulls not distinct;
create index invoices_guardian_idx on public.invoices (guardian_id)
  where guardian_id is not null;

-- The booking's invoice_id is the first family's receipt; the other families' rows share the rule.
create or replace function public.booking_result(p_rule uuid) returns jsonb
  language sql stable set search_path = '' as $$
  with rules as (
    select p_rule as id
    union
    select r.id from public.schedule_rules r where r.first_rule_id = p_rule
  ), lessons as (
    select l.id, l.starts_at, l.ends_at from public.lessons l
    where l.rule_id in (select id from rules) and l.rescheduled_from_id is null
  ), first_lesson as (
    select l.id from public.lessons l
    where l.rule_id = p_rule and l.rescheduled_from_id is null order by l.starts_at limit 1
  )
  select jsonb_build_object(
    'rule_id', p_rule,
    'student_ids', (select coalesce(jsonb_agg(rs.student_id order by rs.student_id), '[]'::jsonb)
                      from public.schedule_rule_students rs where rs.rule_id = p_rule),
    'guardian_ids', (select coalesce(jsonb_agg(distinct s.guardian_id), '[]'::jsonb)
                       from public.schedule_rule_students rs
                       join public.students s on s.id = rs.student_id where rs.rule_id = p_rule),
    'lessons', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'starts_at', starts_at,
                  'ends_at', ends_at) order by starts_at), '[]'::jsonb) from lessons),
    'message_ids', (select coalesce(jsonb_agg(m.id order by m.created_at), '[]'::jsonb)
                      from public.messages m
                      where m.lesson_id = (select id from first_lesson)
                        and m.dedup_key like 'booking_confirmation:%'),
    'invoice_id', (select i.id from public.invoices i
                   where i.rule_id = p_rule and i.guardian_id is null
                   order by i.created_at limit 1))
$$;
