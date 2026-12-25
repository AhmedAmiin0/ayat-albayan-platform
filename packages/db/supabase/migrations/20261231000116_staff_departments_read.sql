-- module: hr
-- staff_departments_read: every department by position, how many still work in it and the first
-- p_faces of them by name, and how many people have none (docs/81-hr.md §6). One JSON value read at
-- one moment, so the numbers add up. A department in use is switched off, never deleted, and is
-- listed all the same. Somebody works until the end of ended_on in the academy's zone (p_tz).
-- Expand only, idempotent.
--
-- MANUAL ROLLBACK (after the code rollback): drop function
--   staff_departments_read(timestamptz, text, integer).

set local lock_timeout = '5s';

create or replace function public.staff_departments_read(
  p_now timestamptz, p_tz text, p_faces integer
) returns jsonb
  language sql stable security definer set search_path = '' as $$
  with working as (
    select s.id, s.department_id, row_number() over (
      partition by s.department_id order by public.search_fold(s.name), s.id) as place
    from public.staff_people s
    where (s.ended_on >= (p_now at time zone p_tz)::date) is not false
  ),
  counted as (
    select w.department_id, count(*)::integer as people,
      jsonb_agg(w.id order by w.place) filter (where w.place <= p_faces) as face_ids
    from working w
    group by w.department_id
  )
  select jsonb_build_object(
    'items', coalesce((
      select jsonb_agg(jsonb_build_object('id', d.id, 'name', d.name, 'position', d.position,
        'active', d.active, 'leader_id', d.leader_id, 'people', coalesce(c.people, 0),
        'face_ids', coalesce(c.face_ids, '[]')) order by d.position, d.name, d.id)
      from public.staff_departments d
      left join counted c on c.department_id = d.id), '[]'),
    'without', coalesce((
      select c.people from counted c where c.department_id is null), 0))
$$;

revoke execute on function public.staff_departments_read(timestamptz, text, integer)
  from public, anon, authenticated;
grant execute on function public.staff_departments_read(timestamptz, text, integer)
  to service_role;
