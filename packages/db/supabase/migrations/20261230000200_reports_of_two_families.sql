-- A report speaks only for its own student when a lesson on a package has students of more than one
-- guardian. The api then sends one child's row (submit-plan.ts), as for a group course, and:
--   lesson_of_families(lesson): that kind of lesson. Twin: waitsForOwnReport in the api.
--   submit_report: the text of 20261229000870 and one rule more. On such a lesson a child without an
--     attendance keeps the status as it is, and the outcome is also written while it is still open.
--     Only a child who was late raises «nobody came» or «excused» at once: the status is never
--     weaker than a sent report, whichever of the report and the automatic close came first.
--     One child on time is «completed» at once; «late» keeps its meaning and its pay, which are a
--     setting of the academy. One student, siblings and group courses: every line as before.
--   lesson_keeps_sent_reports: such a lesson can be open and already hold a sent report. Every
--     writer updates the lesson's row, so the check stands there, under its lock: the lesson is not
--     cancelled or moved (invalid_transition) nor given another time (stale_time), as if its first
--     report had closed it, and an outcome is never weaker than what a sent report says.
--   lesson_student_keeps_report: an outcome for everybody leaves the child whose report was sent.
-- Nothing is rewritten: rows of before stay as they are. RLS and grants: service role, as before.
-- SQL tests: e2e/tests/teaching/shared-lessons/*.sql.spec.ts
-- MANUAL ROLLBACK, the older api first. While the triggers still stand, finish (every child's own
--   report) or settle the open lessons on a package that already hold a submitted report: without
--   them such a lesson can be cancelled, moved or written over. Then drop the two triggers with
--   their functions, re-run submit_report from 20261229000870_seat_report_outcome.sql, then drop
--   function public.lesson_of_families(uuid).

set local lock_timeout = '5s';

create or replace function public.lesson_of_families(p_lesson uuid) returns boolean
  language sql stable set search_path = '' as $$
  select not exists (
           select 1 from public.lessons l join public.schedule_rules r on r.id = l.rule_id
            where l.id = p_lesson and r.counted_on <> 'package')
     and (select count(distinct s.guardian_id) > 1
            from public.lesson_students ls join public.students s on s.id = ls.student_id
           where ls.lesson_id = p_lesson)
$$;
revoke execute on function public.lesson_of_families(uuid) from public, anon, authenticated;
grant execute on function public.lesson_of_families(uuid) to service_role;

create or replace function public.submit_report(p jsonb) returns jsonb
  language plpgsql set search_path = '' as $$
declare
  v_id uuid := (p ->> 'report_id')::uuid;
  v_actor uuid := (p ->> 'actor')::uuid;
  v_before public.lesson_reports;
  v_after public.lesson_reports;
  v_status public.lesson_status;
  v_derived public.lesson_status;
  v_on_package boolean;
  v_families boolean;
begin
  select * into v_before from public.lesson_reports where id = v_id for update;
  if not found then
    raise exception 'report_not_found' using errcode = 'P0001';
  end if;
  perform 1 from public.lessons l where l.id = v_before.lesson_id for update;
  if v_before.version <> (p ->> 'expected_version')::int then
    raise exception 'version_conflict' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.lessons l
             where l.id = v_before.lesson_id
               and l.status in ('cancelled_by_teacher', 'cancelled_by_admin', 'rescheduled')) then
    raise exception 'lesson_cancelled' using errcode = 'P0001';
  end if;

  update public.lesson_reports t
     set attendance = x.attendance, recited = x.recited, new_memorization = x.new_memorization,
         revision = x.revision, theory = x.theory,
         grade_recitation = x.grade_recitation, grade_memorization = x.grade_memorization,
         grade_revision = x.grade_revision, grade_tajweed = x.grade_tajweed,
         grade_engagement = x.grade_engagement, grade_commitment = x.grade_commitment,
         grade_overall = x.grade_overall, notes = x.notes, homework = x.homework,
         next_plan = x.next_plan,
         program = coalesce(x.program, t.program),
         status = 'submitted', version = x.version, submitted_at = x.submitted_at,
         edited_at = x.edited_at, pdf_status = 'pending', pdf_error = null
    from jsonb_populate_record(null::public.lesson_reports, p -> 'report') x
   where t.id = v_id
  returning t.* into v_after;

  insert into public.lesson_report_versions (report_id, version, snapshot, created_by)
  values (v_id, v_after.version, to_jsonb(v_after), v_actor);
  insert into public.audit_log (actor_id, entity, entity_id, action, before, after)
  values (v_actor, 'lesson_reports', v_id,
          case when v_before.version = 0 then 'submit' else 'edit' end,
          to_jsonb(v_before), to_jsonb(v_after));

  if p ? 'lesson_change' then
    perform public.apply_lesson_changes(p -> 'lesson_change');
  elsif p ? 'student' then
    update public.lesson_students ls
       set attendance = (p -> 'student' ->> 'attendance')::public.attendance,
           chargeable = (p -> 'student' ->> 'chargeable')::boolean
     where ls.lesson_id = v_before.lesson_id and ls.student_id = v_before.student_id;
  end if;

  -- The outcome follows the students' attendance (see the header).
  select l.status into v_status from public.lessons l where l.id = v_before.lesson_id;
  v_on_package := not exists (
    select 1 from public.lessons l join public.schedule_rules r on r.id = l.rule_id
     where l.id = v_before.lesson_id and r.counted_on <> 'package');
  v_families := public.lesson_of_families(v_before.lesson_id);
  select case
           when bool_or(ls.attendance = 'on_time') then 'completed'
           when not v_on_package and bool_or(ls.attendance = 'late') then 'completed'
           when v_families and v_status in ('no_show', 'excused')
                and bool_or(ls.attendance = 'late') then 'late'
           when (not v_on_package or v_families) and bool_or(ls.attendance is null) then null
           when bool_or(ls.attendance = 'late') then 'late'
           when bool_or(ls.attendance = 'absent') then 'no_show'
           when bool_or(ls.attendance = 'excused') then 'excused'
         end::public.lesson_status
    into v_derived
    from public.lesson_students ls
   where ls.lesson_id = v_before.lesson_id;
  if v_derived is not null and v_derived <> v_status
     and (v_status in ('completed', 'late', 'no_show', 'excused') or not v_on_package or v_families) then
    update public.lessons l set status = v_derived where l.id = v_before.lesson_id;
    insert into public.audit_log (actor_id, entity, entity_id, action, before, after)
    values (v_actor, 'lessons', v_before.lesson_id, 'status_change',
            jsonb_build_object('status', v_status),
            jsonb_build_object('status', v_derived, 'via', 'report', 'report_id', v_id));
  end if;

  return to_jsonb(v_after);
end $$;

revoke execute on function public.submit_report(jsonb) from public, anon, authenticated;
grant execute on function public.submit_report(jsonb) to service_role;

create or replace function public.lesson_keeps_sent_reports() returns trigger
  language plpgsql set search_path = '' as $$
declare
  -- The weakest first, as submit_report weighs them.
  v_outcomes constant text[] := array['excused', 'no_show', 'late', 'completed'];
  v_said int;
begin
  select max(case ls.attendance when 'on_time' then 4 when 'late' then 3 when 'absent' then 2 else 1 end)
    into v_said
    from public.lesson_students ls
    join public.lesson_reports r on r.lesson_id = ls.lesson_id and r.student_id = ls.student_id
   where ls.lesson_id = new.id and r.status = 'submitted';
  if v_said is null or not public.lesson_of_families(new.id) then
    return new;
  end if;
  if old.status in ('scheduled', 'confirmed')
     and (new.starts_at <> old.starts_at or new.ends_at <> old.ends_at) then
    raise exception 'stale_time' using errcode = 'P0001';
  end if;
  -- An excuse with a reason is the cancellation of a family, not an outcome.
  if new.status <> old.status and new.status not in ('scheduled', 'confirmed')
     and (new.cancel_reason is distinct from old.cancel_reason
          or coalesce(array_position(v_outcomes, new.status::text), 0) < v_said) then
    raise exception 'invalid_transition' using errcode = 'P0001', detail = new.id::text;
  end if;
  return new;
end $$;
revoke execute on function public.lesson_keeps_sent_reports() from public, anon, authenticated;

create trigger lessons_keep_sent_reports before update of status, starts_at, ends_at on public.lessons
  for each row when (old.status is distinct from new.status
                     or old.starts_at is distinct from new.starts_at
                     or old.ends_at is distinct from new.ends_at)
  execute function public.lesson_keeps_sent_reports();

create or replace function public.lesson_student_keeps_report() returns trigger
  language plpgsql set search_path = '' as $$
begin
  -- submit_report writes the report first, so its own word for the child passes.
  if exists (select 1 from public.lesson_reports r
              where r.lesson_id = new.lesson_id and r.student_id = new.student_id
                and r.status = 'submitted' and r.attendance is distinct from new.attendance)
     and public.lesson_of_families(new.lesson_id) then
    new.attendance := old.attendance;
    new.chargeable := old.chargeable;
  end if;
  return new;
end $$;
revoke execute on function public.lesson_student_keeps_report() from public, anon, authenticated;

create trigger lesson_students_keep_report before update of attendance on public.lesson_students
  for each row when (old.attendance is distinct from new.attendance)
  execute function public.lesson_student_keeps_report();

notify pgrst, 'reload schema';
