-- module: hr
-- One staff row per person, kept true from both sides of a login (docs/83-hr.md §6).
--
-- 1. A row that names a teacher holds that teacher's login too: filled when the teacher is named,
--    changed or cleared when the teacher's login is. Another login there is refused
--    (login_mismatch), and a login that is on another row already is a unique violation (409).
-- 2. Deleting a teacher or a login clears that link before the row goes. When it was the last link,
--    the same update writes the name and phone into the staff row, so the person stays on file.
-- 3. The writes that can break this, or the chain of leaders (staff_leaders), take one lock before
--    they touch a row: two at the same moment run one after the other, and the second sees the
--    first. The checks run after the statement, on its final rows.
-- 4. The login and the number of somebody on file change through the API only, which asks for the
--    right to their papers first (docs/83-hr.md §4). The policies teachers_admin and
--    profiles_admin_update go by the base role alone, so a client session is refused here (42501).
--    It neither adds a teacher with a login that is on file, nor gives a teacher such a login, nor
--    deletes a teacher on file.
-- Expand only, idempotent.
--
-- MANUAL ROLLBACK (after the code rollback): drop the triggers staff_people_lock,
--   staff_login_follow, staff_teacher_deleted, staff_sign_in_guard, staff_sign_in_guard_insert and
--   staff_sign_in_guard_delete (teachers), staff_people_lock, staff_login_deleted,
--   staff_sign_in_guard (profiles), staff_people_lock, staff_login_fill, staff_members_one_person
--   (staff_members), then the functions staff_people_lock, staff_login_follow,
--   staff_teacher_deleted, staff_sign_in_guard, staff_login_deleted, staff_login_fill and
--   staff_members_one_person.

set local lock_timeout = '5s';

create or replace function public.staff_people_lock() returns trigger
  language plpgsql set search_path = '' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('staff_people', 0));
  return null;
end $$;

create or replace function public.staff_login_fill() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  new.profile_id := coalesce(new.profile_id,
    (select t.profile_id from public.teachers t where t.id = new.teacher_id));
  return new;
end $$;

create or replace function public.staff_members_one_person() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare v_login uuid;
begin
  select t.profile_id into v_login from public.teachers t where t.id = new.teacher_id;
  if new.teacher_id is not null and new.profile_id is not null
    and new.profile_id is distinct from v_login then
    raise exception 'login_mismatch';
  end if;
  v_login := coalesce(new.profile_id, v_login);
  if exists (
    select 1 from public.staff_members m
    left join public.teachers t on t.id = m.teacher_id
    where m.id <> new.id and (m.profile_id = v_login or t.profile_id = v_login)
  ) then
    raise exception 'duplicate key value violates unique constraint "staff_members_one_person"'
      using errcode = '23505', constraint = 'staff_members_one_person';
  end if;
  return null;
end $$;

create or replace function public.staff_login_follow() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  update public.staff_members set profile_id = new.profile_id where teacher_id = new.id;
  return null;
end $$;

-- A stored name can be empty or longer than own_name takes; a deletion must not fail for it.
create or replace function public.staff_teacher_deleted() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  update public.staff_members m
  set teacher_id = null,
    own_name = case when m.profile_id is null
      then coalesce(nullif(left(btrim(old.display_name_ar), 120), ''), '-') end,
    own_phone_e164 = case when m.profile_id is null then old.phone_e164 end
  where m.teacher_id = old.id;
  return old;
end $$;

create or replace function public.staff_login_deleted() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  update public.staff_members m
  set profile_id = null,
    own_name = case when m.teacher_id is null
      then coalesce(nullif(left(btrim(old.full_name), 120), ''), '-') end,
    own_phone_e164 = case when m.teacher_id is null then old.phone_e164 end
  where m.profile_id = old.id;
  return old;
end $$;

create or replace function public.staff_sign_in_guard() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  -- As json: an insert has no old row, a delete no new one, and a profile no profile_id.
  v_row uuid := (to_jsonb(old) ->> 'id')::uuid;
  v_login uuid := (to_jsonb(new) ->> 'profile_id')::uuid;
begin
  if public.is_client_session() and exists (
    select 1 from public.staff_members m
     where m.teacher_id = v_row or m.profile_id in (v_row, v_login)
  ) then
    raise exception 'staff_sign_in_through_api' using errcode = '42501';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end $$;

revoke execute on function public.staff_people_lock(), public.staff_login_fill(),
  public.staff_members_one_person(), public.staff_login_follow(),
  public.staff_teacher_deleted(), public.staff_login_deleted(),
  public.staff_sign_in_guard() from public, anon, authenticated;

drop trigger if exists staff_people_lock on public.staff_members;
create trigger staff_people_lock
  before insert or update of teacher_id, profile_id, manager_id, department_id
  on public.staff_members for each statement execute function public.staff_people_lock();
drop trigger if exists staff_login_fill on public.staff_members;
create trigger staff_login_fill before insert or update of teacher_id on public.staff_members
  for each row when (new.teacher_id is not null) execute function public.staff_login_fill();
drop trigger if exists staff_members_one_person on public.staff_members;
create trigger staff_members_one_person
  after insert or update of teacher_id, profile_id on public.staff_members
  for each row execute function public.staff_members_one_person();

drop trigger if exists staff_people_lock on public.teachers;
create trigger staff_people_lock before delete or update of profile_id on public.teachers
  for each statement execute function public.staff_people_lock();
drop trigger if exists staff_login_follow on public.teachers;
create trigger staff_login_follow after update of profile_id on public.teachers
  for each row when (new.profile_id is distinct from old.profile_id)
  execute function public.staff_login_follow();
drop trigger if exists staff_teacher_deleted on public.teachers;
create trigger staff_teacher_deleted before delete on public.teachers
  for each row execute function public.staff_teacher_deleted();

drop trigger if exists staff_people_lock on public.profiles;
create trigger staff_people_lock before delete on public.profiles
  for each statement execute function public.staff_people_lock();
drop trigger if exists staff_login_deleted on public.profiles;
create trigger staff_login_deleted before delete on public.profiles
  for each row execute function public.staff_login_deleted();

drop trigger if exists staff_sign_in_guard on public.teachers;
create trigger staff_sign_in_guard before update of profile_id, phone_e164 on public.teachers
  for each row when (new.profile_id is distinct from old.profile_id
    or new.phone_e164 is distinct from old.phone_e164)
  execute function public.staff_sign_in_guard();
drop trigger if exists staff_sign_in_guard_insert on public.teachers;
create trigger staff_sign_in_guard_insert before insert on public.teachers
  for each row when (new.profile_id is not null) execute function public.staff_sign_in_guard();
drop trigger if exists staff_sign_in_guard_delete on public.teachers;
create trigger staff_sign_in_guard_delete before delete on public.teachers
  for each row execute function public.staff_sign_in_guard();
drop trigger if exists staff_sign_in_guard on public.profiles;
create trigger staff_sign_in_guard before update of phone_e164 on public.profiles
  for each row when (new.phone_e164 is distinct from old.phone_e164)
  execute function public.staff_sign_in_guard();
