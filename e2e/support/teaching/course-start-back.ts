import { randomUUID } from 'node:crypto';
import type postgres from 'postgres';
import type { Tx } from '../core/rls';
import { assistant, one, student, subscription } from '../sales/assistant';
import { teacher } from './course-stop';
import { e2eTeacher } from './teacher-clash';

// Helpers of e2e/tests/teaching/course-start-back.sql.spec.ts (migration 20261219000700).

type Db = ReturnType<typeof postgres> | Tx;
const MIN = 60_000;

interface Course {
  teacher: string;
  student: string;
  sub: string;
  actor: string;
}
interface Back {
  from: string;
  to: string;
}

/** The Riyadh calendar day `n` days from today on the database clock. */
export async function riyadhDay(db: Db, n: number): Promise<string> {
  return one(
    await db<{ d: string }[]>`select ((now() at time zone 'Asia/Riyadh')::date
    + ${n}::int)::text as d`,
  ).d;
}

/** A family, an 8-lesson package starting in 10 days, a teacher and a sales actor (rolled back). */
export async function course(tx: Tx, tag: string, phone: string): Promise<Course> {
  const actor = await assistant(tx, tag);
  const s = await student(tx, { phone });
  const sub = await subscription(tx, s, { price: 200, startsOn: await riyadhDay(tx, 10) });
  return { teacher: await teacher(tx), student: s, sub, actor };
}

const startsBack = (c: Course, back?: Back) =>
  back ? { starts_back: { subscription_id: c.sub, ...back, tz: 'Asia/Riyadh' } } : {};

const lessonAt = (day: string) => {
  const starts = new Date(`${day}T14:00:00Z`);
  return { starts, ends: new Date(starts.getTime() + 30 * MIN) };
};

/** create_booking of one 17:00 Riyadh lesson on `day`: the package's unless `untied`. */
export function tied(i: { course: Course; day: string; back?: Back; untied?: boolean }) {
  const { starts, ends } = lessonAt(i.day);
  return {
    rule: {
      teacher_id: i.course.teacher,
      duration_min: 30,
      start_time_local: '17:00',
      tz: 'Asia/Riyadh',
      byday: [starts.getUTCDay()],
      starts_on: i.day,
      ends_on: null,
      meeting_link: null,
      package: i.untied ? null : '8',
      client_request_id: randomUUID(),
      subscription_id: i.untied ? null : i.course.sub,
    },
    student_ids: i.untied ? [] : [i.course.student],
    lead: null,
    new_guardian: null,
    new_student: null,
    messages: [],
    makeup_of: null,
    lessons: [
      {
        starts_at: starts.toISOString(),
        ends_at: ends.toISOString(),
        meeting_link: null,
        override_reason: null,
      },
    ],
    invoice: null,
    audit: { after: { kind: 'course_start_back_test' } },
    ...startsBack(i.course, i.back),
  };
}

export async function book(db: Db, payload: Booking, actor: string): Promise<string> {
  return one(
    await db<{ r: { rule_id: string } }[]>`select public.create_booking(
    ${db.json(payload)}, ${actor}) as r`,
  ).r.rule_id;
}

interface CourseMoveInput {
  course: Course;
  rule: string;
  day: string;
  ended: string;
  back?: Back;
}

/** change_course of the package onto 17:00 Riyadh from `day`, its `rule` ending on `ended`. */
export function moveCourse(i: CourseMoveInput) {
  const c = i.course;
  return {
    client_request_id: randomUUID(),
    subscription_id: c.sub,
    starts_on: i.day,
    actor: c.actor,
    end_rules: [{ id: i.rule, ends_on: i.ended, changes: [] }],
    new_rules: [
      {
        id: randomUUID(),
        teacher_id: c.teacher,
        duration_min: 30,
        start_time_local: '17:00',
        tz: 'Asia/Riyadh',
        byday: [lessonAt(i.day).starts.getUTCDay()],
        starts_on: i.day,
        ends_on: null,
        meeting_link: null,
        package: '8',
        created_from_lead_id: null,
        subscription_id: c.sub,
        first_rule_id: null,
        student_ids: [c.student],
        lessons: [],
      },
    ],
    audit: {
      entity: 'subscriptions',
      entity_id: c.sub,
      action: 'course_change',
      before: {},
      after: {},
    },
    ...startsBack(c, i.back),
  };
}

type Booking = ReturnType<typeof tied>;
type CourseMove = ReturnType<typeof moveCourse>;

export async function change(tx: Tx, p: CourseMove): Promise<void> {
  await tx`select public.change_course(${tx.json(p)})`;
}

export async function startsOn(db: Db, sub: string): Promise<string> {
  return one(
    await db<{ d: string }[]>`select starts_on::text as d from public.subscriptions
    where id = ${sub}`,
  ).d;
}

/** The start-date audit rows of the package, oldest first. */
export async function moves(db: Db, sub: string): Promise<{ before: unknown; after: unknown }[]> {
  const rows = await db<{ before: unknown; after: unknown }[]>`select before, after
    from public.audit_log where entity = 'subscriptions' and entity_id = ${sub}
      and action = 'update' order by at, id`;
  return rows.map(({ before, after }) => ({ before, after }));
}

/** A held lesson of the student `n` Riyadh days from today, 01:00: v_package_lessons counts it. */
export async function held(tx: Tx, c: Course, n: number): Promise<void> {
  const { id } = one(
    await tx<{ id: string }[]>`insert into public.lessons
      (teacher_id, starts_at, ends_at, status)
    select ${c.teacher}, d + interval '1 hour', d + interval '90 minutes', 'completed'
    from (select (((now() at time zone 'Asia/Riyadh')::date + ${n}::int)::timestamp
      at time zone 'Asia/Riyadh') as d) x returning id`,
  );
  await tx`insert into public.lesson_students (lesson_id, student_id) values (${id}, ${c.student})`;
}

/** Committed for the race: the e2e teacher, a new family and its package starting in 320 days. */
export async function raceCourse(sql: ReturnType<typeof postgres>): Promise<Course> {
  const t = await e2eTeacher(sql);
  const phone = `+9665${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`;
  const g = one(
    await sql<{ id: string }[]>`insert into public.guardians
    (name, phone_e164, country, tz) values ('سباق', ${phone}, 'SA', 'Asia/Riyadh') returning id`,
  );
  const s = one(
    await sql<{ id: string }[]>`insert into public.students
    (guardian_id, name, name_normalized, tz) values (${g.id}, 'سباق', 'سباق', 'Asia/Riyadh')
    returning id`,
  );
  const sub = one(
    await sql<{ id: string }[]>`insert into public.subscriptions (student_id,
      package, duration, lessons_total, price, currency, price_source, starts_on)
    values (${s.id}, '8', 30, 8, 200, 'SAR', '{}'::jsonb,
      (now() at time zone 'Asia/Riyadh')::date + 320) returning id`,
  );
  return { teacher: t.id, student: s.id, sub: sub.id, actor: t.profile_id };
}

/** Deletes the race's committed rows (audit_log keeps its rows, as for every write). */
export async function dropRace(sql: ReturnType<typeof postgres>, c: Course): Promise<void> {
  await sql`delete from public.lessons where rule_id in
    (select id from public.schedule_rules where subscription_id = ${c.sub})`;
  await sql`delete from public.schedule_rules where subscription_id = ${c.sub}`;
  await sql`delete from public.subscriptions where id = ${c.sub}`;
  const g = one(
    await sql<{ guardian_id: string }[]>`select guardian_id from public.students
    where id = ${c.student}`,
  );
  await sql`delete from public.students where id = ${c.student}`;
  await sql`delete from public.guardians where id = ${g.guardian_id}`;
}
