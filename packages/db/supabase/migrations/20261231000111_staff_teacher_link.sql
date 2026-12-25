-- module: hr
-- A login on file that is a teacher's, or becomes one (docs/81-hr.md §6): one person stays one row.
--
-- 1. staff_teacher_fill: a row that is given a login also names that login's teacher, as
--    staff_login_fill (staff_person_rules) does the other way round. So a second row for the same
--    person is refused by the first unique key (409), whichever link it names.
-- 2. staff_teacher_attach: when a login already on file becomes a teacher, with a new teacher row
--    or an older one, that row gets the teacher. A teacher who is on another row is refused before
--    that, by staff_login_follow, which fires first (triggers fire in the order of their names).
-- 3. A new teacher can now write a staff row, so it takes the lock of staff_person_rules first.
-- No row is on file yet, so nothing is filled in here. Expand only, idempotent.
--
-- MANUAL ROLLBACK (after the code rollback): drop the triggers staff_teacher_fill on staff_members,
--   staff_teacher_attach and staff_people_lock_insert on teachers, then the functions
--   staff_teacher_fill() and staff_teacher_attach().

set local lock_timeout = '5s';

create or replace function public.staff_teacher_fill() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  new.teacher_id := (select t.id from public.teachers t where t.profile_id = new.profile_id);
  return new;
end $$;

create or replace function public.staff_teacher_attach() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  update public.staff_members set teacher_id = new.id
  where profile_id = new.profile_id and teacher_id is null;
  return null;
end $$;

revoke execute on function public.staff_teacher_fill(), public.staff_teacher_attach()
  from public, anon, authenticated;

drop trigger if exists staff_teacher_fill on public.staff_members;
create trigger staff_teacher_fill before insert or update of profile_id on public.staff_members
  for each row when (new.profile_id is not null and new.teacher_id is null)
  execute function public.staff_teacher_fill();

drop trigger if exists staff_people_lock_insert on public.teachers;
create trigger staff_people_lock_insert before insert on public.teachers
  for each statement execute function public.staff_people_lock();
drop trigger if exists staff_teacher_attach on public.teachers;
create trigger staff_teacher_attach after insert or update of profile_id on public.teachers
  for each row when (new.profile_id is not null)
  execute function public.staff_teacher_attach();
