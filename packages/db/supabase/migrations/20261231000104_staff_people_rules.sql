-- module: hr
-- Two rules no single row can check (docs/81-hr.md §3).
--
-- 1. One row per person. A person's login is the row's profile, or else its teacher's login. With a
--    teacher set, profile_id is that teacher's login or empty, and no other row has that login, by
--    its own profile or through its own teacher. When a teacher's login changes, a copy on the
--    staff row follows it and the same check runs, so a login already on another row is refused.
-- 2. No circle of leaders. The walk up from the new leader is as long as the chain; UNION visits a
--    person once, so it ends even if an old circle were there.
--
-- Both read other rows, so the writes that can break them take one lock before they touch a row:
-- two at the same moment run one after the other, and the second sees the first. The checks run
-- after the statement, on its final rows, so one update may swap two people.
-- Expand only, idempotent.
--
-- MANUAL ROLLBACK (after the code rollback): drop the triggers staff_people_lock and
--   staff_login_follow on teachers and staff_members_one_person, staff_members_no_circle and
--   staff_people_lock on staff_members, then their four functions.

set local lock_timeout = '5s';

create or replace function public.staff_people_lock() returns trigger
  language plpgsql set search_path = '' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('staff_people', 0));
  return null;
end $$;

create or replace function public.staff_members_one_person() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare v_login uuid;
begin
  select t.profile_id into v_login from public.teachers t where t.id = new.teacher_id;
  if new.teacher_id is not null and new.profile_id is not null
    and new.profile_id is distinct from v_login then
    raise exception 'staff_login_not_the_teachers' using errcode = '23514';
  end if;
  v_login := coalesce(new.profile_id, v_login);
  if exists (
    select 1 from public.staff_members m
    left join public.teachers t on t.id = m.teacher_id
    where m.id <> new.id and (m.profile_id = v_login or t.profile_id = v_login)
  ) then
    raise exception 'staff_login_taken' using errcode = '23505';
  end if;
  return null;
end $$;

create or replace function public.staff_login_follow() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  -- An empty copy stays empty; the write itself makes staff_members_one_person check the row.
  update public.staff_members m
  set profile_id = case when m.profile_id is null then null else new.profile_id end
  where m.teacher_id = new.id;
  return null;
end $$;

create or replace function public.staff_members_no_circle() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if exists (
    with recursive leaders (id) as (
      select new.manager_id
      union
      select m.manager_id from public.staff_members m join leaders l on l.id = m.id
      where m.manager_id is not null
    )
    select 1 from leaders l where l.id = new.id
  ) then
    raise exception 'staff_leader_circle' using errcode = '23514';
  end if;
  return null;
end $$;

revoke execute on function public.staff_people_lock(), public.staff_members_one_person(),
  public.staff_login_follow(), public.staff_members_no_circle() from public, anon, authenticated;

drop trigger if exists staff_people_lock on public.staff_members;
create trigger staff_people_lock
  before insert or update of teacher_id, profile_id, manager_id on public.staff_members
  for each statement execute function public.staff_people_lock();

drop trigger if exists staff_members_one_person on public.staff_members;
create trigger staff_members_one_person
  after insert or update of teacher_id, profile_id on public.staff_members
  for each row execute function public.staff_members_one_person();

drop trigger if exists staff_members_no_circle on public.staff_members;
create trigger staff_members_no_circle
  after insert or update of manager_id on public.staff_members
  for each row when (new.manager_id is not null)
  execute function public.staff_members_no_circle();

drop trigger if exists staff_people_lock on public.teachers;
create trigger staff_people_lock before update of profile_id on public.teachers
  for each statement execute function public.staff_people_lock();

drop trigger if exists staff_login_follow on public.teachers;
create trigger staff_login_follow after update of profile_id on public.teachers
  for each row when (new.profile_id is distinct from old.profile_id)
  execute function public.staff_login_follow();
