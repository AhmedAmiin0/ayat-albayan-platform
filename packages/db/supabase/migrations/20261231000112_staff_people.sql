-- module: hr
-- Reading the staff list (docs/81-hr.md §4, §6). The API passes the clock, so a page and the state
-- of its papers are told by one moment.
--
-- 1. staff_people: who a staff row is, with the name and phone of the teacher, the login or the row
--    itself, the role, the department's name, the leader who counts (staff_leader_of) and the one
--    chosen for this person alone (manager_id). Service role only.
-- 2. staff_away_today: whether a teacher is off at some time of the day it is where they live.
-- 3. staff_page: one page by name, p_limit + 1 rows after (p_after_name, p_after_id). p_leader cuts
--    the rows to one leader's people, p_ids to a set the API already chose (the state of papers).
--    The name is searched as search_fold reads it, so أ and ا are one letter; p_digits in the phone.
-- 4. staff_counts: the people still working and those off today, for the quick chips.
-- 5. staff_paper_facts: what the state of somebody's papers is worked out from (papersChip in
--    @ab/shared), of the given people, or without p_ids of everybody still working, or with p_left
--    of everybody who has left. `replaced` holds the kind of each paper a newer one took the place
--    of: it is kept, and proposed for deletion, as long as the others. One JSON value, so the row
--    limit of the REST layer never cuts it.
-- Somebody works until the end of ended_on, counted in the academy's zone (p_tz).
-- Expand only, idempotent.
--
-- MANUAL ROLLBACK (after the code rollback): drop the functions staff_paper_facts(uuid, uuid[],
--   boolean, timestamptz, text), staff_counts(uuid, timestamptz, text), staff_page(uuid, text,
--   text, uuid, boolean, text, uuid[], timestamptz, text, text, uuid, integer) and
--   staff_away_today(uuid, timestamptz), then the view staff_people.

set local lock_timeout = '5s';

create or replace view public.staff_people with (security_invoker = true) as
select m.id,
  coalesce(t.display_name_ar, p.full_name, m.own_name) as name,
  coalesce(t.phone_e164, p.phone_e164, m.own_phone_e164)::text as phone_e164,
  coalesce(p.role, case when t.id is not null then 'teacher'::public.user_role end) as role,
  m.teacher_id, m.profile_id, m.job_title,
  m.department_id, d.name as department_name, public.staff_leader_of(m.id) as leader_id,
  m.work_kind, m.lives_abroad, m.started_on, m.ended_on, m.end_kind, m.version,
  m.manager_id
from public.staff_members m
left join public.teachers t on t.id = m.teacher_id
left join public.profiles p on p.id = m.profile_id
left join public.staff_departments d on d.id = m.department_id;
revoke all on public.staff_people from public, anon, authenticated;
grant select on public.staff_people to service_role;

create or replace function public.staff_away_today(p_teacher uuid, p_now timestamptz)
  returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.teachers t
    cross join lateral (
      select date_trunc('day', p_now at time zone t.tz) as local_day) today
    join public.teacher_time_off o on o.teacher_id = t.id
      and o.starts_at < (today.local_day + interval '1 day') at time zone t.tz
      and o.ends_at > today.local_day at time zone t.tz
    where t.id = p_teacher)
$$;

create or replace function public.staff_page(
  p_leader uuid, p_search text, p_digits text, p_department uuid, p_no_department boolean,
  p_state text, p_ids uuid[], p_now timestamptz, p_tz text,
  p_after_name text, p_after_id uuid, p_limit integer
) returns table (
  member_id uuid, name text, name_key text, role public.user_role, teacher_id uuid,
  profile_id uuid, job_title text, department_id uuid, department_name text, leader_id uuid,
  work_kind text, ended_on date, contract_kind text, paid_by text, away_today boolean
)
  language sql stable security definer set search_path = '' as $$
  with people as (
    select s.*, public.search_fold(s.name) as name_key,
      (p_now at time zone p_tz)::date as today
    from public.staff_people s
    where (p_leader is null or s.leader_id = p_leader)
      and (p_ids is null or s.id = any (p_ids))
      and (p_department is null or s.department_id = p_department)
      and (not p_no_department or s.department_id is null)
  )
  select s.id, s.name, s.name_key, s.role, s.teacher_id,
    s.profile_id, s.job_title, s.department_id, s.department_name, s.leader_id,
    s.work_kind, s.ended_on, c.kind, c.paid_by, away.today
  from people s
  cross join lateral (select public.staff_away_today(s.teacher_id, p_now) as today) away
  left join public.staff_contracts c on c.member_id = s.id
    and daterange(c.from_day, c.until_day, '[]') @> s.today
  where case p_state
      when 'left' then s.ended_on < s.today
      when 'away' then away.today and (s.ended_on >= s.today) is not false
      else (s.ended_on >= s.today) is not false end
    and (p_search is null
      or strpos(s.name_key, public.search_fold(p_search)) > 0
      or strpos(s.phone_e164, p_digits) > 0)
    and (p_after_id is null or (s.name_key, s.id) > (p_after_name, p_after_id))
  order by s.name_key, s.id
  limit least(greatest(p_limit, 1), 100) + 1
$$;

create or replace function public.staff_counts(p_leader uuid, p_now timestamptz, p_tz text)
  returns table (working integer, away_today integer)
  language sql stable security definer set search_path = '' as $$
  select count(*)::integer,
    (count(*) filter (where public.staff_away_today(s.teacher_id, p_now)))::integer
  from public.staff_people s
  where (p_leader is null or s.leader_id = p_leader)
    and (s.ended_on >= (p_now at time zone p_tz)::date) is not false
$$;

create or replace function public.staff_paper_facts(
  p_leader uuid, p_ids uuid[], p_left boolean, p_now timestamptz, p_tz text
) returns jsonb
  language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'member_id', s.id,
    'owner', jsonb_build_object('is_teacher', s.teacher_id is not null,
      'lives_abroad', s.lives_abroad, 'ended_on', s.ended_on),
    'contracts', coalesce((
      select jsonb_agg(jsonb_build_object('id', c.id, 'until_day', c.until_day))
      from public.staff_contracts c where c.member_id = s.id), '[]'),
    'papers', coalesce((
      select jsonb_agg(jsonb_build_object('kind_id', a.kind_id, 'contract_id', a.contract_id,
        'valid_until', a.valid_until, 'accepted_at', a.accepted_at))
      from public.staff_papers a
      where a.member_id = s.id and a.deleted_at is null and a.replaced_by is null), '[]'),
    'replaced', coalesce((
      select jsonb_agg(a.kind_id) from public.staff_papers a
      where a.member_id = s.id and a.deleted_at is null and a.replaced_by is not null), '[]'))),
    '[]')
  from public.staff_people s
  where (p_leader is null or s.leader_id = p_leader)
    and case when p_ids is null
      then ((s.ended_on >= (p_now at time zone p_tz)::date) is not false) <> p_left
      else s.id = any (p_ids) end
$$;

revoke execute on function public.staff_away_today(uuid, timestamptz),
  public.staff_page(uuid, text, text, uuid, boolean, text, uuid[], timestamptz, text, text, uuid,
    integer),
  public.staff_counts(uuid, timestamptz, text),
  public.staff_paper_facts(uuid, uuid[], boolean, timestamptz, text)
  from public, anon, authenticated;
grant execute on function public.staff_away_today(uuid, timestamptz),
  public.staff_page(uuid, text, text, uuid, boolean, text, uuid[], timestamptz, text, text, uuid,
    integer),
  public.staff_counts(uuid, timestamptz, text),
  public.staff_paper_facts(uuid, uuid[], boolean, timestamptz, text) to service_role;
