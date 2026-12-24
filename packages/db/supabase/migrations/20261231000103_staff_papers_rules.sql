-- module: hr
-- What the papers of the staff file must agree on (docs/81-hr.md §6).
--
-- 1. A paper of the kind `contract` names a contract of the same person and has no last day of its
--    own: staff_contracts.until_day is the one truth. No other kind names a contract.
-- 2. A paper takes the place of another only once it is accepted, and only for the same person and
--    kind. So a waiting upload never silences the reminder of the paper it wants to replace.
-- 3. An opening is written once. A trigger refuses every change, also from the service role, but
--    for one: a deleted login's id cleared by its foreign key.
-- The paper checks run after the statement, so one update may accept a paper and put it in place.
-- Expand only, idempotent.
--
-- MANUAL ROLLBACK (after the code rollback): drop the trigger staff_papers_agree on staff_papers
--   and the triggers staff_opens_append_only and staff_opens_no_truncate on staff_opens, then their
--   two functions.

set local lock_timeout = '5s';

create or replace function public.staff_papers_agree() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if exists (
    select 1 from public.staff_paper_kinds k
    left join public.staff_contracts c on c.id = new.contract_id and c.member_id = new.member_id
    where k.id = new.kind_id and case when k.key = 'contract'
      then c.id is null or new.valid_until is not null
      else new.contract_id is not null end
  ) then
    raise exception 'paper_contract';
  end if;
  if exists (
    select 1 from public.staff_papers old_one
    join public.staff_papers next_one on next_one.id = old_one.replaced_by
    where new.id in (old_one.id, next_one.id) and (
      next_one.accepted_at is null
      or next_one.member_id <> old_one.member_id or next_one.kind_id <> old_one.kind_id)
  ) then
    raise exception 'paper_replaces';
  end if;
  return null;
end $$;
revoke execute on function public.staff_papers_agree() from public, anon, authenticated;

drop trigger if exists staff_papers_agree on public.staff_papers;
create trigger staff_papers_agree
  after insert or update of member_id, kind_id, contract_id, valid_until, accepted_at, replaced_by
  on public.staff_papers
  for each row execute function public.staff_papers_agree();

create or replace function public.staff_opens_append_only() returns trigger
  language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.opened_by is null
    and to_jsonb(new) - 'opened_by' = to_jsonb(old) - 'opened_by' then
    return new;
  end if;
  raise exception 'staff_opens_append_only' using errcode = '23514';
end $$;

drop trigger if exists staff_opens_append_only on public.staff_opens;
create trigger staff_opens_append_only before update or delete on public.staff_opens
  for each row execute function public.staff_opens_append_only();
drop trigger if exists staff_opens_no_truncate on public.staff_opens;
create trigger staff_opens_no_truncate before truncate on public.staff_opens
  for each statement execute function public.staff_opens_append_only();
