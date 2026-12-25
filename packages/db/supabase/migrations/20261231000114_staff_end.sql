-- module: hr
-- The end of somebody's work (docs/81-hr.md §6): the last day and how it ended on the person, and
-- the contract that runs over that day closed on it, in one transaction.
--
-- 1. staff_contracts.closed_on, until_day_was: the day such a closing wrote and the last day it
--    replaced, so that taking the end back also gives the contract its own last day again.
-- 2. staff_contracts_reopen: does that, for a contract whose last day nobody changed since. It stays
--    closed where another contract of the person now covers those days, and where it was open before
--    and has been made fixed since: a fixed contract needs the day it has now.
-- 3. staff_end_work: false when p_version is not the last one (409 changed). Another day over an
--    earlier end starts from the contract as it was before that end.
-- 4. staff_undo_end: false when no end is written, or p_version is not the last one: an end that
--    somebody else set since is not taken back unseen.
-- A contract that would start after the last day is left as it is: a list, not a lock.
-- Expand only, idempotent.
--
-- MANUAL ROLLBACK (after the code rollback): drop the functions staff_undo_end(uuid, integer),
--   staff_end_work(uuid, integer, date, text) and staff_contracts_reopen(uuid), then the columns
--   closed_on and until_day_was of staff_contracts.

set local lock_timeout = '5s';

alter table public.staff_contracts
  add column if not exists closed_on date,
  add column if not exists until_day_was date;

create or replace function public.staff_contracts_reopen(p_member uuid) returns void
  language sql volatile security definer set search_path = '' as $$
  update public.staff_contracts c
  set closed_on = null, until_day_was = null,
    until_day = case when c.until_day = c.closed_on
      and not (c.kind = 'fixed' and c.until_day_was is null)
      and not exists (
        select 1 from public.staff_contracts o
        where o.member_id = c.member_id and o.id <> c.id
          and daterange(o.from_day, o.until_day, '[]')
            && daterange(c.from_day, c.until_day_was, '[]'))
      then c.until_day_was else c.until_day end
  where c.member_id = p_member and c.closed_on is not null
$$;

create or replace function public.staff_end_work(
  p_member uuid, p_version integer, p_day date, p_kind text
) returns boolean
  language plpgsql volatile security definer set search_path = '' as $$
begin
  update public.staff_members m set ended_on = p_day, end_kind = p_kind, version = m.version + 1
  where m.id = p_member and m.version = p_version;
  if not found then
    return false;
  end if;
  perform public.staff_contracts_reopen(p_member);
  update public.staff_contracts c
  set closed_on = p_day, until_day_was = c.until_day, until_day = p_day
  where c.member_id = p_member and c.from_day <= p_day
    and (c.until_day is null or c.until_day > p_day);
  return true;
end $$;

create or replace function public.staff_undo_end(p_member uuid, p_version integer) returns boolean
  language plpgsql volatile security definer set search_path = '' as $$
begin
  update public.staff_members m set ended_on = null, end_kind = null, version = m.version + 1
  where m.id = p_member and m.version = p_version and m.ended_on is not null;
  if not found then
    return false;
  end if;
  perform public.staff_contracts_reopen(p_member);
  return true;
end $$;

revoke execute on function public.staff_contracts_reopen(uuid),
  public.staff_end_work(uuid, integer, date, text), public.staff_undo_end(uuid, integer)
  from public, anon, authenticated;
grant execute on function public.staff_end_work(uuid, integer, date, text),
  public.staff_undo_end(uuid, integer) to service_role;
