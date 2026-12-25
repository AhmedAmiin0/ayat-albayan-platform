-- A group that still collects its seats already holds its hours. Its rule is active, but its
-- lessons are written only when the group is confirmed, so raise_teacher_clash (20261123000200)
-- also looks at the active rules not counted on the package that have no lesson yet (one moved in
-- from another group is not one of their own). Their hours are worked out in the rule's own zone:
-- the local day of the slot, the day before (a lesson past midnight) and the day after. Once the
-- lessons exist they alone say which hours are taken, so an hour freed by moving one lesson is
-- free. A slot may name its rule_id: the lessons of a group being confirmed do not clash with their
-- own rule. An override_reason lets a slot pass, as before. Whoever writes a seat rule takes
-- lock_teachers and asks raise_teacher_clash for its hours first, in the same transaction, as a
-- booking does. In the hour a clock change skips or repeats, the hour held can be the other one
-- than the generator's (wallToUtc).
-- SQL test: e2e/tests/teaching/seat-lessons/seat-rule-clash*.sql.spec.ts
-- MANUAL ROLLBACK, before the one of 800: re-run raise_teacher_clash from
--   20261123000200_teacher_clash_lock.sql, then drop function public.unwritten_rule_clash(jsonb).

set local lock_timeout = '5s';

create or replace function public.unwritten_rule_clash(p_slots jsonb) returns boolean
  language sql stable set search_path = '' as $$
  select exists (
    select 1
    from jsonb_to_recordset(p_slots) as n(teacher_id uuid, rule_id uuid, starts_at timestamptz,
                                          ends_at timestamptz, override_reason text)
    join public.schedule_rules r on r.teacher_id = n.teacher_id and r.status = 'active'
      and r.counted_on <> 'package' and r.id is distinct from n.rule_id
    cross join generate_series(-1, 1) as k(days)
    cross join lateral (select (n.starts_at at time zone r.tz)::date + k.days as day) d
    cross join lateral (select (d.day + r.start_time_local) at time zone r.tz as starts_at) s
    where nullif(n.override_reason, '') is null
      and extract(dow from d.day)::smallint = any(r.byday)
      and d.day >= r.starts_on and (r.ends_on is null or d.day <= r.ends_on)
      and s.starts_at < n.ends_at
      and s.starts_at + make_interval(mins => r.duration_min) > n.starts_at
      and not exists (select 1 from public.lessons l
                       where l.rule_id = r.id and l.rescheduled_from_id is null)
  )
$$;
revoke execute on function public.unwritten_rule_clash(jsonb) from public, anon, authenticated;
grant execute on function public.unwritten_rule_clash(jsonb) to service_role;

-- Statuses: OCCUPYING_LESSON_STATUSES in packages/schedule (lessons/state-machine).
create or replace function public.raise_teacher_clash(p_slots jsonb) returns void
  language plpgsql set search_path = '' as $$
begin
  if exists (
    select 1
    from jsonb_to_recordset(p_slots) as n(id uuid, teacher_id uuid, starts_at timestamptz,
                                          ends_at timestamptz, override_reason text)
    join public.lessons l on l.teacher_id = n.teacher_id
      and l.status in ('scheduled', 'confirmed', 'completed', 'late', 'no_show')
      and l.starts_at < n.ends_at and l.ends_at > n.starts_at
      and l.id is distinct from n.id
    where nullif(n.override_reason, '') is null
  ) or public.unwritten_rule_clash(p_slots) then
    raise exception 'teacher_clash' using errcode = 'P0001';
  end if;
end $$;

revoke execute on function public.raise_teacher_clash(jsonb) from public, anon, authenticated;
grant execute on function public.raise_teacher_clash(jsonb) to service_role;
