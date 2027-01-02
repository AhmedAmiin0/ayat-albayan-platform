-- module: hr
-- staff_papers_ending(p_from, p_until): the accepted papers and the contracts whose last day lies
-- in these days, a person each, with who they are to be told by (docs/83-hr.md §6). Which of them
-- is due today, and for whom nothing is due, is decided by remindersDue in @ab/shared.
-- A paper of a contract has no day of its own, so it is never listed beside its contract. One that
-- is renewed is left out, whatever day the newer one ends: a contract that another follows from the
-- day after it at the latest, and a paper beside an accepted one of its kind with a later last day.
-- A paper without a last day renews nothing: an id for life may stand beside a passport.
-- One JSON value, so the row limit of the REST layer never cuts it. Both days are read from the
-- partial indexes staff_papers_valid_idx and staff_contracts_until_idx.
-- Expand only, idempotent.
--
-- MANUAL ROLLBACK (after the code rollback): drop function staff_papers_ending(date, date).

set local lock_timeout = '5s';

create or replace function public.staff_papers_ending(p_from date, p_until date) returns jsonb
  language sql stable security definer set search_path = '' as $$
  with papers as (
    select a.member_id, jsonb_agg(jsonb_build_object('id', a.id, 'kind_id', a.kind_id,
      'contract_id', a.contract_id, 'valid_until', a.valid_until,
      'accepted_at', a.accepted_at) order by a.id) as items
    from public.staff_papers a
    where a.deleted_at is null and a.replaced_by is null and a.accepted_at is not null
      and a.valid_until between p_from and p_until
      and not exists (
        select 1 from public.staff_papers n
        where n.member_id = a.member_id and n.kind_id = a.kind_id and n.contract_id is null
          and n.deleted_at is null and n.replaced_by is null and n.accepted_at is not null
          and n.valid_until > a.valid_until)
    group by a.member_id
  ),
  contracts as (
    select c.member_id, jsonb_agg(jsonb_build_object('id', c.id, 'from_day', c.from_day,
      'until_day', c.until_day) order by c.id) as items
    from public.staff_contracts c
    where c.until_day between p_from and p_until
      and not exists (
        select 1 from public.staff_contracts n
        where n.member_id = c.member_id and n.from_day > c.from_day
          and n.from_day <= c.until_day + 1)
    group by c.member_id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'profile_id', m.profile_id,
    'owner', jsonb_build_object('ended_on', m.ended_on),
    'papers', coalesce(p.items, '[]'),
    'contracts', coalesce(c.items, '[]')) order by m.id), '[]')
  from public.staff_members m
  left join papers p on p.member_id = m.id
  left join contracts c on c.member_id = m.id
  where p.member_id is not null or c.member_id is not null
$$;

revoke execute on function public.staff_papers_ending(date, date) from public, anon, authenticated;
grant execute on function public.staff_papers_ending(date, date) to service_role;

notify pgrst, 'reload schema';
