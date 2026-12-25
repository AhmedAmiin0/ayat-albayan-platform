-- module: hr
-- «Add the people who are here already» (docs/81-hr.md §6): teachers and logins with no staff row.
--
-- 1. staff_link_problem: why a teacher and a login cannot be named on a staff row, or null. Unknown,
--    a family's login and a test account all answer not_found; a login that is not that teacher's
--    answers login_mismatch. Creating and editing a row ask it too.
-- 2. staff_candidates: who has no row yet, by name; a teacher with a login is one person. Not
--    active: the teacher left, or the login is switched off. phone_tail: the last four digits of
--    the number that staff_people will show, to tell two of one name apart; the rest stays here.
-- 3. staff_import: adds each person or says why not; the rest go on. It takes the lock of
--    staff_person_rules once for the whole list, so nobody is added twice at the same moment. The
--    activity lines are written with the people, so none is added without a line.
-- Expand only, idempotent.
--
-- MANUAL ROLLBACK (after the code rollback): drop the functions staff_import(jsonb, uuid),
--   staff_candidates() and staff_link_problem(uuid, uuid).

set local lock_timeout = '5s';

create or replace function public.staff_link_problem(p_teacher uuid, p_login uuid) returns text
  language sql stable security definer set search_path = '' as $$
  select case
    when p_teacher is not null and t.id is null then 'not_found'
    when coalesce(p_login, t.profile_id) is not null and p.id is null then 'not_found'
    when p_teacher is not null and p_login is not null
      and t.profile_id is distinct from p_login then 'login_mismatch'
  end
  from (values (p_teacher, p_login)) asked (teacher, login)
  left join public.teachers t on t.id = asked.teacher
  left join public.profiles p on p.id = coalesce(asked.login, t.profile_id)
    and p.role in ('admin', 'teacher', 'assistant', 'sales') and not p.is_test
$$;

create or replace function public.staff_candidates()
  returns table (
    teacher_id uuid, profile_id uuid, name text, role public.user_role, active boolean,
    phone_tail text)
  language sql stable security definer set search_path = '' as $$
  select t.id, p.id, person.name, coalesce(p.role, 'teacher'),
    coalesce(t.status = 'active', true) and p.disabled_at is null,
    right(coalesce(t.phone_e164, p.phone_e164), 4)
  from public.teachers t
  full join public.profiles p on p.id = t.profile_id
  cross join lateral (select coalesce(t.display_name_ar, p.full_name) as name) person
  where (t.id is not null or p.role in ('admin', 'teacher', 'assistant', 'sales'))
    and p.is_test is not true
    and not exists (select 1 from public.staff_members m where m.teacher_id = t.id)
    and not exists (select 1 from public.staff_members m where m.profile_id = p.id)
  order by public.search_fold(person.name), coalesce(t.id, p.id)
$$;

create or replace function public.staff_import(p_people jsonb, p_actor uuid) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_asked record;
  v_reason text;
  v_member uuid;
  v_added jsonb := '[]';
  v_skipped jsonb := '[]';
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('staff_people', 0));
  for v_asked in
    select a.teacher_id, a.profile_id
    from jsonb_to_recordset(p_people) as a (teacher_id uuid, profile_id uuid)
  loop
    v_reason := coalesce(
      public.staff_link_problem(v_asked.teacher_id, v_asked.profile_id),
      (select 'already_there' from public.staff_members m
        left join public.teachers t on t.id = v_asked.teacher_id
        where m.teacher_id = v_asked.teacher_id
          or m.profile_id = coalesce(v_asked.profile_id, t.profile_id)
        limit 1));
    if v_reason is null then
      insert into public.staff_members (teacher_id, profile_id, created_by)
      values (v_asked.teacher_id, v_asked.profile_id, p_actor)
      returning id into v_member;
      v_added := v_added || to_jsonb(v_member);
    else
      v_skipped := v_skipped || jsonb_build_object('teacher_id', v_asked.teacher_id,
        'profile_id', v_asked.profile_id, 'reason', v_reason);
    end if;
  end loop;
  insert into public.audit_log (actor_id, entity, entity_id, action)
  select p_actor, 'staff_members', one.id::uuid, 'staff.import'
  from jsonb_array_elements_text(v_added) as one (id);
  return jsonb_build_object('added', v_added, 'skipped', v_skipped);
end $$;

revoke execute on function public.staff_link_problem(uuid, uuid), public.staff_candidates(),
  public.staff_import(jsonb, uuid) from public, anon, authenticated;
grant execute on function public.staff_link_problem(uuid, uuid), public.staff_candidates(),
  public.staff_import(jsonb, uuid) to service_role;
