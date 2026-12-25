-- module: hr
-- The two writes of a staff paper that touch two rows, each in one transaction (docs/81-hr.md §6).
--
-- 1. staff_paper_add: a paper the office adds, accepted at once; with p_replaces it takes the place
--    of an older one. The new paper's id.
-- 2. staff_paper_accept: the office takes over a paper the person sent. false when it no longer
--    waits, so of two people who accept it at once one is told so. p_set_day false keeps the day
--    the person wrote; else p_day is the last day, null for none.
-- 3. staff_paper_replace: puts p_by in the place of p_old, for these two only. An old paper that is
--    not accepted, is deleted or was replaced meanwhile raises paper_replaces, and nothing of the
--    write stays.
-- What a paper must agree on otherwise (its contract, its person, its kind): staff_papers_rules.
-- Expand only, idempotent.
--
-- MANUAL ROLLBACK (after the code rollback): drop the functions staff_paper_accept(uuid, uuid,
--   uuid, uuid, boolean, date), staff_paper_add(uuid, uuid, uuid, text, text, integer, text, date,
--   uuid, uuid) and staff_paper_replace(uuid, uuid).

set local lock_timeout = '5s';

create or replace function public.staff_paper_replace(p_old uuid, p_by uuid) returns void
  language plpgsql volatile security definer set search_path = '' as $$
begin
  update public.staff_papers o set replaced_by = n.id
  from public.staff_papers n
  where o.id = p_old and n.id = p_by and o.id <> n.id
    and o.member_id = n.member_id and o.kind_id = n.kind_id
    and o.accepted_at is not null and o.deleted_at is null and o.replaced_by is null;
  if not found then
    raise exception 'paper_replaces';
  end if;
end $$;

create or replace function public.staff_paper_add(
  p_member uuid, p_kind uuid, p_contract uuid, p_path text, p_mime text, p_size integer,
  p_title text, p_day date, p_replaces uuid, p_actor uuid
) returns uuid
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  insert into public.staff_papers (member_id, kind_id, contract_id, path, mime, size, title,
    valid_until, accepted_at, accepted_by, created_by)
  values (p_member, p_kind, p_contract, p_path, p_mime, p_size, p_title,
    p_day, now(), p_actor, p_actor)
  returning id into v_id;
  if p_replaces is not null then
    perform public.staff_paper_replace(p_replaces, v_id);
  end if;
  return v_id;
end $$;

create or replace function public.staff_paper_accept(
  p_member uuid, p_paper uuid, p_replaces uuid, p_actor uuid, p_set_day boolean, p_day date
) returns boolean
  language plpgsql volatile security definer set search_path = '' as $$
begin
  update public.staff_papers a set accepted_at = now(), accepted_by = p_actor,
    valid_until = case when p_set_day then p_day else a.valid_until end
  where a.id = p_paper and a.member_id = p_member
    and a.accepted_at is null and a.deleted_at is null and a.replaced_by is null;
  if not found then
    return false;
  end if;
  if p_replaces is not null then
    perform public.staff_paper_replace(p_replaces, p_paper);
  end if;
  return true;
end $$;

revoke execute on function public.staff_paper_replace(uuid, uuid),
  public.staff_paper_add(uuid, uuid, uuid, text, text, integer, text, date, uuid, uuid),
  public.staff_paper_accept(uuid, uuid, uuid, uuid, boolean, date)
  from public, anon, authenticated;
grant execute on function
  public.staff_paper_add(uuid, uuid, uuid, text, text, integer, text, date, uuid, uuid),
  public.staff_paper_accept(uuid, uuid, uuid, uuid, boolean, date) to service_role;
