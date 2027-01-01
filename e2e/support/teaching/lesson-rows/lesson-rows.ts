import type { Tx } from '../../core/rls';
import type { ChildRow, LessonRow, PackageRow, RuleRow, TeacherRow } from './lesson-rows.types';

// Rows a lesson function reads, written straight into a transaction that is rolled back. Every
// call makes its own teacher or family, so no lesson of another spec is ever in the way.

const idOf = (rows: readonly { id: string }[]): string => {
  const [row] = rows;
  if (!row) throw new Error('row not written');
  return row.id;
};

let families = 0;
/** Invented numbers of a block no other spec uses. */
const nextPhone = (): string => {
  families += 1;
  return `+96650009${String(families).padStart(4, '0')}`;
};

export async function teacherRow(tx: Tx, rates: TeacherRow = {}): Promise<string> {
  const { rate30 = null, rate45 = null, rate60 = null } = rates;
  return idOf(
    await tx<{ id: string }[]>`insert into public.teachers
      (display_name_ar, gender, tz, rate_30, rate_45, rate_60)
      values ('معلمة الحلقات', 'female', 'Asia/Riyadh', ${rate30}, ${rate45}, ${rate60})
      returning id`,
  );
}

/** A child of a new family in Riyadh; `teacher` is the assigned teacher, `tz` the child's clock. */
export async function childRow(tx: Tx, child: ChildRow = {}): Promise<string> {
  const { teacher = null, status = 'active', tz = 'Asia/Riyadh' } = child;
  const family = idOf(
    await tx<{ id: string }[]>`insert into public.guardians (name, phone_e164, country, tz)
      values ('ولي أمر الحلقات', ${nextPhone()}, 'SA', 'Asia/Riyadh') returning id`,
  );
  return idOf(
    await tx<{ id: string }[]>`insert into public.students
      (guardian_id, name, name_normalized, tz, teacher_id, status)
      values (${family}, 'طالب الحلقات', 'طالب الحلقات', ${tz}, ${teacher}, ${status})
      returning id`,
  );
}

/** Another child of the same family, with the same teacher and status. */
export async function siblingRow(tx: Tx, child: string): Promise<string> {
  return idOf(
    await tx<{ id: string }[]>`insert into public.students
      (guardian_id, name, name_normalized, tz, teacher_id, status)
      select guardian_id, name, name_normalized, tz, teacher_id, status
        from public.students where id = ${child} returning id`,
  );
}

/** An active rule from last month on, in Riyadh. */
export async function ruleRow(tx: Tx, rule: RuleRow): Promise<string> {
  const at = rule.weeklyAt ?? null;
  return idOf(
    await tx<{ id: string }[]>`insert into public.schedule_rules
      (teacher_id, duration_min, start_time_local, tz, byday, starts_on, package)
      select ${rule.teacher}::uuid, 45, coalesce(w.at::time, '17:00'), 'Asia/Riyadh',
             case when w.at is null then '{0,1,2,3,4,5,6}'::smallint[]
                  else array[extract(dow from w.at)::smallint] end,
             (now() at time zone 'Asia/Riyadh')::date - 30, ${rule.package ?? null}::public.package_size
        from (select ${at}::text::timestamptz at time zone 'Asia/Riyadh' as at) w
      returning id`,
  );
}

const plainLesson = {
  minutes: 45,
  status: 'scheduled',
  rule: null,
  children: [],
  instant: false,
  makeupOf: null,
} satisfies Partial<LessonRow>;

export async function lessonRow(tx: Tx, lesson: LessonRow): Promise<string> {
  const l = { ...plainLesson, ...lesson };
  const id = idOf(
    await tx<{ id: string }[]>`insert into public.lessons
      (teacher_id, rule_id, starts_at, ends_at, status, instant, makeup_of_id, makeup_student_id)
      values (${l.teacher}, ${l.rule}, ${l.at}::text::timestamptz,
              ${l.at}::text::timestamptz + make_interval(mins => ${l.minutes}::int), ${l.status},
              ${l.instant}, ${l.makeupOf?.lesson ?? null}, ${l.makeupOf?.child ?? null})
      returning id`,
  );
  await tx`insert into public.lesson_students (lesson_id, student_id)
    select ${id}, child from unnest(${l.children}::uuid[]) child`;
  return id;
}

/** A package of 45-minute lessons. */
export async function packageRow(tx: Tx, input: PackageRow): Promise<string> {
  const p = { usedBefore: 0, status: 'active', cancelKind: null, usedAtStop: null, ...input };
  return idOf(
    await tx<{ id: string }[]>`insert into public.subscriptions
      (student_id, duration, lessons_total, lessons_used_before, price, price_source, starts_on,
       status, cancel_kind, lessons_used_at_stop)
      values (${p.child}, 45, ${p.total}, ${p.usedBefore}, 0, '{}'::jsonb,
              (now() at time zone 'Asia/Riyadh')::date + ${p.startsIn}::int, ${p.status},
              ${p.cancelKind}, ${p.usedAtStop}) returning id`,
  );
}
