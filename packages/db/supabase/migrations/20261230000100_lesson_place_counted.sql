-- A place on a lesson that does not count on the student's package (R-SCH-13). `chargeable` alone
-- cannot say so: a submitted report, an outcome, a move or the horizon job writes it again.
--   schedule_rule_students.counted, lesson_students.counted: false = this place was given free.
--   course_pause_lessons.counted_before: what it was when a pause took the student off the lesson.
--   lesson_students_counted_inherit: a new row takes it from the open pause the student comes back
--     from, else from the lesson it replaces, else from the rule's student.
--   course_pause_restore (20261028000956): who comes back from a pause joins no lesson of a shared
--     rule they had no place on before it.
--   lesson_students_instant_not_chargeable (20261229000810): a place that does not count is never
--     chargeable, whichever writer sets it; the other two conditions are the older text.
--   trial_ahead (20261025000661): a free place without a weekly rule is no imported trial.
--   apply_lesson_changes (20261219000300): a rule that replaces another keeps it per student, and
--     `end_rule.take` ('move' | 'cancel') asks refuse_shared_rule first, under the rule's lock;
--     every other line is the same function, search_path and grants.
--   refuse_shared_rule(rule, lessons, take), R-SCH-14: «this lesson and all after it» never takes
--     another student's lesson along, nor cancels the lessons of two families on a rule without a
--     package. raise_course_tie(tie): course_unattributed whose detail names the student to take
--     off first and the lesson to open; no lesson while that student is paused (resumed first).
-- Every row there is gets true, so every answer stays the one of before.
-- RLS: the tables keep their policies; only the service role writes them.
-- SQL tests: e2e/tests/teaching/lesson-places/{counted,pause,take-rest}.sql.spec.ts
-- MANUAL ROLLBACK. The code goes back alone only while no course is shared: the older api does not
--   send end_rule.take, so moving or cancelling a lesson and all after it would take the added
--   student's lessons along. Take every added student off first («this lesson and all after it»), or
--   keep the code. This file goes after the code's, 20261230000120's and 20261230000110's, then:
--   1. run again, each from its file, only the statement «create or replace function»:
--      apply_lesson_changes from 20261219000300_rule_ended_before_start.sql,
--      lesson_students_instant_not_chargeable from 20261229000810_seat_off_package.sql,
--      trial_ahead from 20261025000661_pick_trial_date_guards.sql,
--      course_pause_restore from 20261028000956_course_pause_rpcs.sql;
--   2. drop trigger lesson_students_counted_inherit on public.lesson_students;
--      drop trigger course_pause_lessons_counted on public.course_pause_lessons;
--   3. drop function public.lesson_students_counted_inherit(), public.course_pause_lessons_counted(),
--        public.refuse_shared_rule(uuid, uuid[], text), public.raise_course_tie(jsonb);
--   4. alter table public.lesson_students drop column counted;
--      alter table public.schedule_rule_students drop column counted;
--      alter table public.course_pause_lessons drop column counted_before;

set local lock_timeout = '5s';

alter table public.schedule_rule_students add column if not exists counted boolean not null default true;
alter table public.lesson_students add column if not exists counted boolean not null default true;
alter table public.course_pause_lessons add column if not exists counted_before boolean not null default true;

comment on column public.lesson_students.counted is
  'false: this place never uses the student''s package, whatever the outcome (R-SCH-13).';
comment on column public.schedule_rule_students.counted is
  'false: the lessons this rule makes never use the student''s package (R-SCH-13).';

-- Before the pause deletes the student's row (course_pause_window).
create or replace function public.course_pause_lessons_counted() returns trigger
  language plpgsql set search_path = '' as $$
begin
  new.counted_before := coalesce((
    select ls.counted from public.course_pauses cp
      join public.lesson_students ls on ls.student_id = cp.student_id and ls.lesson_id = new.lesson_id
     where cp.id = new.pause_id), true);
  return new;
end $$;
drop trigger if exists course_pause_lessons_counted on public.course_pause_lessons;
create trigger course_pause_lessons_counted before insert on public.course_pause_lessons
  for each row execute function public.course_pause_lessons_counted();

-- A student of a shared rule comes back on the lessons the pause took them off, and on those made
-- since; never on an older one they had no place on.
create or replace function public.course_pause_restore(p_pause uuid, p_cutoff timestamptz) returns jsonb
  language plpgsql set search_path = '' as $$
declare
  cp public.course_pauses;
  v_back uuid[];
  v_joined uuid[];
begin
  select * into cp from public.course_pauses where id = p_pause;
  with back as (
    update public.lessons l set status = 'scheduled', cancel_reason = null
      from public.course_pause_lessons pl
     where pl.pause_id = p_pause and pl.kind = 'cancelled' and l.id = pl.lesson_id
       and l.status = 'cancelled_by_admin' and l.starts_at >= p_cutoff and l.starts_at > now()
    returning l.id
  ) select coalesce(array_agg(id), '{}') into v_back from back;
  update public.lesson_students ls set chargeable = pl.chargeable_before
    from public.course_pause_lessons pl
   where pl.pause_id = p_pause and pl.lesson_id = ls.lesson_id and ls.student_id = cp.student_id
     and ls.lesson_id = any(v_back);
  -- Hand-over (siblings both paused on one group rule): a lesson this student would rejoin that another pause
  -- cancelled (its student was left alone on it) is booked again: that pause now records it as 'left' and its
  -- student leaves it (its own resume re-adds it with chargeable_before); this student joins it below. Its own
  -- statement: the joined insert must see the lesson scheduled (one statement's CTEs share one snapshot).
  with handed as (
    update public.course_pause_lessons o set kind = 'left'
      from public.lessons l, public.course_pauses op
     where o.lesson_id = l.id and o.pause_id <> p_pause and o.kind = 'cancelled' and op.id = o.pause_id
       and l.status = 'cancelled_by_admin' and l.starts_at >= p_cutoff and l.starts_at > now()
       and (exists (select 1 from public.course_pause_lessons pl
                     where pl.pause_id = p_pause and pl.lesson_id = l.id and pl.kind = 'left')
            or (l.rule_id = any(cp.shared_rule_ids) and l.created_at >= cp.created_at and exists (
              select 1 from public.schedule_rule_students rs where rs.rule_id = l.rule_id and rs.student_id = cp.student_id)))
    returning o.lesson_id, op.student_id
  ), gone as (
    delete from public.lesson_students ls using handed h where ls.lesson_id = h.lesson_id and ls.student_id = h.student_id
    returning ls.lesson_id
  )
  update public.lessons l set status = 'scheduled', cancel_reason = null
   where l.id in (select lesson_id from handed) and l.status = 'cancelled_by_admin';
  with joined as (
    insert into public.lesson_students (lesson_id, student_id, chargeable)
    select l.id, cp.student_id, coalesce(pl.chargeable_before, true)
    from public.lessons l
    left join public.course_pause_lessons pl on pl.pause_id = p_pause and pl.lesson_id = l.id and pl.kind = 'left'
    where l.status in ('scheduled', 'confirmed') and l.starts_at >= p_cutoff and l.starts_at > now()
      and (pl.lesson_id is not null or (l.rule_id = any(cp.shared_rule_ids) and l.created_at >= cp.created_at and exists (
        select 1 from public.schedule_rule_students rs where rs.rule_id = l.rule_id and rs.student_id = cp.student_id)))
    on conflict do nothing
    returning lesson_id
  ) select coalesce(array_agg(lesson_id), '{}') into v_joined from joined;
  delete from public.course_pause_lessons where pause_id = p_pause and lesson_id = any(v_back || v_joined);
  return jsonb_build_object('reopened', to_jsonb(v_back), 'rejoined', to_jsonb(v_joined));
end $$;
revoke execute on function public.course_pause_restore(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.course_pause_restore(uuid, timestamptz) to service_role;

create or replace function public.lesson_students_counted_inherit() returns trigger
  language plpgsql set search_path = '' as $$
begin
  if new.counted then
    new.counted := coalesce(
      (select pl.counted_before from public.course_pause_lessons pl
         join public.course_pauses cp on cp.id = pl.pause_id
        where pl.lesson_id = new.lesson_id and cp.student_id = new.student_id and cp.resumed_at is null
          and pl.kind = 'left'),
      (select was.counted from public.lessons l
         join public.lesson_students was on was.lesson_id = l.rescheduled_from_id
        where l.id = new.lesson_id and was.student_id = new.student_id),
      (select rs.counted from public.lessons l
         join public.schedule_rule_students rs on rs.rule_id = l.rule_id
        where l.id = new.lesson_id and rs.student_id = new.student_id),
      true);
  end if;
  return new;
end $$;
-- Before lesson_students_instant_not_chargeable: triggers of one event fire in the order of names.
drop trigger if exists lesson_students_counted_inherit on public.lesson_students;
create trigger lesson_students_counted_inherit before insert on public.lesson_students
  for each row execute function public.lesson_students_counted_inherit();

create or replace function public.lesson_students_instant_not_chargeable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.chargeable and (not new.counted or exists (
    select 1 from public.lessons l
      left join public.schedule_rules r on r.id = l.rule_id
     where l.id = new.lesson_id
       and (l.instant or coalesce(r.counted_on, 'package') <> 'package')
  )) then
    new.chargeable := false;
  end if;
  return new;
end;
$$;

create or replace function public.trial_ahead(p_students uuid[]) returns boolean
  language sql stable set search_path = '' as $$
  select exists (
    select 1 from public.lesson_students ls
      join public.lessons l on l.id = ls.lesson_id
      left join public.schedule_rules r on r.id = l.rule_id
    where ls.student_id = any(p_students) and l.status in ('scheduled', 'confirmed')
      and l.starts_at > now()
      and (r.package = 'trial'
           or (l.rule_id is null and ls.counted and not ls.chargeable and not l.instant
               and l.makeup_of_id is null)))
$$;

-- The detail is `student|instant`, never a name: the database's log keeps it.
create or replace function public.raise_course_tie(p_tie jsonb) returns void
  language plpgsql set search_path = '' as $$
begin
  if p_tie is not null then
    raise exception 'course_unattributed' using errcode = 'P0001', detail = concat(p_tie->>'student_id', '|', p_tie->>'starts_at');
  end if;
end $$;
revoke execute on function public.raise_course_tie(jsonb) from public, anon, authenticated;
grant execute on function public.raise_course_tie(jsonb) to service_role;

-- p_lessons: the lessons taken. A rule nobody stands on (old imports) is left as it was. The student
-- named is one who is not the owner; for a move, last, a student of the rule whom a lesson misses,
-- who would come back on its replacement; for a cancel on a rule without a package, one who is not
-- of the family that stood on it first.
create or replace function public.refuse_shared_rule(p_rule uuid, p_lessons uuid[], p_take text) returns void
  language plpgsql set search_path = '' as $$
begin
  perform public.raise_course_tie((
    with r as (
      select r.id, s.student_id as owner from public.schedule_rules r
        left join public.subscriptions s on s.id = r.subscription_id
       where r.id = p_rule and exists (select 1 from public.schedule_rule_students rs where rs.rule_id = r.id)
    ), ahead as (
      select l.id, l.starts_at from public.lessons l
       where l.rule_id = p_rule and l.status in ('scheduled', 'confirmed') and l.starts_at > now()
    ), tied as (
      select ls.student_id, 1 as rank from r
        join public.lesson_students ls on ls.lesson_id = any(p_lessons)
       where ls.student_id is distinct from r.owner
         and (r.owner is not null or (p_take = 'move' and not exists (
           select 1 from public.schedule_rule_students rs
            where rs.rule_id = r.id and rs.student_id = ls.student_id)))
      union all
      select rs.student_id, 2 from r join public.schedule_rule_students rs on rs.rule_id = r.id
       where r.owner is not null and rs.student_id <> r.owner and exists (select 1 from ahead)
      union all
      select rs.student_id, 3 from r join public.schedule_rule_students rs on rs.rule_id = r.id
       where p_take = 'move' and exists (
         select 1 from unnest(p_lessons) t where not exists (
           select 1 from public.lesson_students ls where ls.lesson_id = t and ls.student_id = rs.student_id))
      union all
      select f.student_id, 4 from (
        -- Everybody on the rule or on a lesson taken; who is on a lesson only joined after the rule.
        select s.id as student_id, s.guardian_id,
               first_value(s.guardian_id) over (order by rs.created_at nulls last, s.id) as first_family
          from r cross join public.students s
          left join public.schedule_rule_students rs on rs.rule_id = r.id and rs.student_id = s.id
         where r.owner is null and p_take = 'cancel'
           and (rs.student_id is not null or s.id in (
             select ls.student_id from public.lesson_students ls where ls.lesson_id = any(p_lessons)))) f
       where f.guardian_id is distinct from f.first_family
    )
    select jsonb_build_object('student_id', t.student_id, 'starts_at', (
             select a.starts_at from ahead a
              where not exists (select 1 from public.course_pauses cp
                                 where cp.student_id = t.student_id and cp.resumed_at is null)
              order by exists (select 1 from public.lesson_students ls
                                where ls.lesson_id = a.id and ls.student_id = t.student_id) desc, a.starts_at
              limit 1))
      from tied t order by t.rank, t.student_id limit 1));
end $$;
revoke execute on function public.refuse_shared_rule(uuid, uuid[], text) from public, anon, authenticated;
grant execute on function public.refuse_shared_rule(uuid, uuid[], text) to service_role;

create or replace function public.apply_lesson_changes(p jsonb) returns void
  language plpgsql set search_path = '' as $$
declare
  v_actor uuid := (p ->> 'actor')::uuid;
  c record;
begin
  -- The teachers of the lessons it changes too, before any row lock: change_course moves lessons
  -- in one call and inserts in a later one, and edit_lesson_time takes the teacher, then the row.
  perform public.lock_teachers(array(
    select (x ->> 'teacher_id')::uuid from jsonb_array_elements(coalesce(p -> 'lessons', '[]'::jsonb)) x
    union
    select l.teacher_id from public.lessons l
     where l.id in (select (ch ->> 'id')::uuid
                      from jsonb_array_elements(coalesce(p -> 'changes', '[]'::jsonb)) ch)));

  if p ? 'end_rule' then
    -- Ended now when nothing is left: the last day is before today or before the rule starts.
    update public.schedule_rules s
       set ends_on = greatest(s.starts_on - 1, e.ends_on),
           status = case
             when e.ends_on < greatest(s.starts_on, (now() at time zone s.tz)::date) then 'ended'
             else 'active' end::public.schedule_rule_status
      from (select (p -> 'end_rule' ->> 'ends_on')::date as ends_on) e
     where s.id = (p -> 'end_rule' ->> 'id')::uuid and s.status = 'active';
    if not found then
      raise exception 'rule_not_active' using errcode = 'P0001';
    end if;
    -- Under the teacher's and the rule's lock: nobody joins one of these lessons meanwhile.
    if p #>> '{end_rule,take}' is not null then
      perform public.refuse_shared_rule((p #>> '{end_rule,id}')::uuid, array(
        select (ch ->> 'id')::uuid from jsonb_array_elements(coalesce(p -> 'changes', '[]'::jsonb)) ch),
        p #>> '{end_rule,take}');
    end if;
  end if;

  for c in
    select * from jsonb_to_recordset(coalesce(p -> 'changes', '[]'::jsonb)) as x(
      id uuid, from_status public.lesson_status, to_status public.lesson_status,
      cancel_reason text, confirmed_at timestamptz, confirmed_by uuid,
      attendance public.attendance, chargeable boolean, students jsonb)
  loop
    update public.lessons l
       set status = c.to_status,
           cancel_reason = coalesce(c.cancel_reason, l.cancel_reason),
           confirmed_at = coalesce(c.confirmed_at, l.confirmed_at),
           confirmed_by = coalesce(c.confirmed_by, l.confirmed_by)
     where l.id = c.id and l.status = c.from_status;
    if not found then
      raise exception 'invalid_transition' using errcode = 'P0001', detail = c.id::text;
    end if;
    update public.lesson_students ls
       set attendance = coalesce(c.attendance, ls.attendance),
           chargeable = coalesce(c.chargeable, ls.chargeable)
     where ls.lesson_id = c.id;
    update public.lesson_students ls
       set attendance = coalesce(s.attendance, ls.attendance),
           chargeable = coalesce(s.chargeable, ls.chargeable)
      from jsonb_to_recordset(coalesce(c.students, '[]'::jsonb))
        as s(student_id uuid, attendance public.attendance, chargeable boolean)
     where ls.lesson_id = c.id and ls.student_id = s.student_id;
  end loop;

  if p ? 'new_rule' then
    insert into public.schedule_rules (id, teacher_id, duration_min, start_time_local, tz, byday,
                                       starts_on, ends_on, meeting_link, package,
                                       created_from_lead_id, subscription_id, first_rule_id,
                                       created_by)
    select r.id, r.teacher_id, r.duration_min, r.start_time_local, r.tz, r.byday, r.starts_on,
           r.ends_on, r.meeting_link, r.package, r.created_from_lead_id, r.subscription_id,
           r.first_rule_id, v_actor
    from jsonb_to_record(p -> 'new_rule') as r(
      id uuid, teacher_id uuid, duration_min smallint, start_time_local time, tz text,
      byday smallint[], starts_on date, ends_on date, meeting_link text,
      package public.package_size, created_from_lead_id uuid, subscription_id uuid,
      first_rule_id uuid);
    -- A place that does not count on the package stays so on the rule that replaces this one.
    insert into public.schedule_rule_students (rule_id, student_id, counted)
    select (p -> 'new_rule' ->> 'id')::uuid, s::uuid, coalesce(was.counted, true)
    from jsonb_array_elements_text(p -> 'new_rule' -> 'student_ids') as s
    left join public.schedule_rule_students was
      on was.rule_id = (p -> 'end_rule' ->> 'id')::uuid and was.student_id = s::uuid;
  end if;

  perform public.raise_teacher_clash(coalesce(p -> 'lessons', '[]'::jsonb));

  insert into public.lessons (id, rule_id, teacher_id, starts_at, ends_at, meeting_link,
                              override_reason, rescheduled_from_id, created_by)
  select x.id, x.rule_id, x.teacher_id, x.starts_at, x.ends_at, x.meeting_link,
         x.override_reason, x.rescheduled_from_id, v_actor
  from jsonb_to_recordset(coalesce(p -> 'lessons', '[]'::jsonb)) as x(
    id uuid, rule_id uuid, teacher_id uuid, starts_at timestamptz, ends_at timestamptz,
    meeting_link text, override_reason text, rescheduled_from_id uuid);
  insert into public.lesson_students (lesson_id, student_id)
  select x.id, s::uuid
  from jsonb_to_recordset(coalesce(p -> 'lessons', '[]'::jsonb)) as x(id uuid, student_ids jsonb)
  cross join lateral jsonb_array_elements_text(x.student_ids) as s;

  insert into public.messages (direction, phone_e164, guardian_id, lesson_id, template_key,
                               template_params, status, dedup_key, scheduled_for, created_by)
  select 'outbound', m.phone_e164, m.guardian_id, m.lesson_id, m.template_key,
         m.template_params, 'queued', m.dedup_key, now(), v_actor
  from jsonb_to_recordset(coalesce(p -> 'messages', '[]'::jsonb)) as m(
    phone_e164 text, guardian_id uuid, lesson_id uuid, template_key text,
    template_params jsonb, dedup_key text)
  on conflict (dedup_key) do nothing;

  if p ? 'audit' then
    insert into public.audit_log (actor_id, entity, entity_id, action, before, after)
    select v_actor, a.entity, a.entity_id, a.action, a.before, a.after
    from jsonb_to_record(p -> 'audit') as a(entity text, entity_id uuid, action text,
                                            before jsonb, after jsonb);
  end if;
end $$;

revoke execute on function public.apply_lesson_changes(jsonb) from public, anon, authenticated;
grant execute on function public.apply_lesson_changes(jsonb) to service_role;
