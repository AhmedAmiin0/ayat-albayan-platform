-- module: hr
-- Who leads whom (docs/81-hr.md §4).
--
-- 1. staff_leader_of(member): manager_id, else the leader of the department, else nobody; never the
--    person. Every list and decision of a leader asks this one function. A leader who has ended is
--    still named: the page shows it and the office names another.
-- 2. No circle: the chain of leaders never comes back to its start, whichever of manager_id,
--    department_id and leader_id is written (manager_circle). The walk uses the same function and
--    is as long as the chain; UNION visits a person once, so it ends even on an old circle.
--    A new step always leaves the written member, or arrives at the new leader of a department, so
--    the walk starts there. staff_people_lock (staff_person_rules) makes two writes wait in line.
-- Expand only, idempotent.
--
-- MANUAL ROLLBACK (after the code rollback): drop the triggers staff_no_circle on staff_members and
--   staff_departments and staff_people_lock on staff_departments, then the functions
--   staff_no_circle() and staff_leader_of(uuid).

set local lock_timeout = '5s';

create or replace function public.staff_leader_of(member uuid) returns uuid
  language sql stable security definer set search_path = '' as $$
  select nullif(coalesce(m.manager_id, d.leader_id), m.id)
  from public.staff_members m
  left join public.staff_departments d on d.id = m.department_id
  where m.id = member;
$$;
revoke execute on function public.staff_leader_of(uuid) from public, anon, authenticated;
grant execute on function public.staff_leader_of(uuid) to service_role;

-- The argument names the column of the person where the walk starts.
create or replace function public.staff_no_circle() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare v_start uuid := (to_jsonb(new) ->> tg_argv[0])::uuid;
begin
  if exists (
    with recursive leaders (id) as (
      select public.staff_leader_of(v_start)
      union
      select public.staff_leader_of(l.id) from leaders l where l.id is not null
    )
    select 1 from leaders l where l.id = v_start
  ) then
    raise exception 'manager_circle';
  end if;
  return null;
end $$;
revoke execute on function public.staff_no_circle() from public, anon, authenticated;

drop trigger if exists staff_no_circle on public.staff_members;
create trigger staff_no_circle
  after insert or update of manager_id, department_id on public.staff_members
  for each row execute function public.staff_no_circle('id');

drop trigger if exists staff_people_lock on public.staff_departments;
create trigger staff_people_lock before insert or update of leader_id on public.staff_departments
  for each statement execute function public.staff_people_lock();
drop trigger if exists staff_no_circle on public.staff_departments;
create trigger staff_no_circle after insert or update of leader_id on public.staff_departments
  for each row when (new.leader_id is not null)
  execute function public.staff_no_circle('leader_id');
