import type { Sql } from 'postgres';
import { BASE, HOUR } from '../edit-time';
import { family, type Tx } from '../core/rls';
import { withSql } from '../core/schedule';
import { teacher } from '../people/hr';
import { leave, lessonAt, moveLesson } from './stand-in';

// Helpers of stand-in-race.sql.spec.ts: committed rows, because two sessions must both see them;
// dropped again at the end. The teachers are new, so no other spec's lesson clashes with theirs.

const DAY = 24 * HOUR;
const PHONE = '+966500000137';

const world = async (tx: Tx) => {
  const away = await teacher(tx, { name: 'معلمة في إجازة' });
  const other = await teacher(tx, { name: 'معلمة بديلة' });
  const student = await family(tx, { phone: PHONE, teacherId: away });
  const off = await leave(tx, { teacher: away, from: BASE, to: BASE + DAY });
  const lesson = await lessonAt(tx, { teacher: away, at: BASE + HOUR, student });
  return { away, other, student, off, lesson };
};
export type World = Awaited<ReturnType<typeof world>>;

async function drop(sql: Sql, { away, other, student, off }: World): Promise<void> {
  const both = [away, other];
  await sql`delete from public.audit_log where entity = 'lessons' and entity_id in (
    select id from public.lessons where teacher_id in ${sql(both)})`;
  await sql`delete from public.lessons where teacher_id = ${other}`;
  await sql`delete from public.lessons where teacher_id = ${away}`;
  await sql`delete from public.teacher_time_off where id = ${off}`;
  await sql`delete from public.students where id = ${student}`;
  await sql`delete from public.guardians where phone_e164 = ${PHONE}`;
  await sql`delete from public.teachers where id in ${sql(both)}`;
}

/** One lesson that waits for an answer in a leave, for two sessions. */
export async function onWaitingLesson(run: (sql: Sql, w: World) => Promise<void>): Promise<void> {
  await withSql(async (sql) => {
    const w = await sql.begin(world);
    try {
      await run(sql, w);
    } finally {
      await drop(sql, w);
    }
  });
}

/** The stand-in of the page of the leave, by `through` in place of apply_lesson_changes. */
export async function giveToOther(tx: Tx, w: World, through?: string): Promise<void> {
  await moveLesson(tx, {
    ...{ lesson: w.lesson, fromStatus: 'scheduled', teacher: w.other, at: BASE + HOUR },
    ...{ inLeave: w.off, standInFor: w.away },
    ...(through === undefined ? {} : { through }),
  });
}

/** apply_lesson_changes without its row lock, for this session only; its name. */
export async function withoutTheLock(tx: Tx): Promise<string> {
  const [row] = await tx<{ body: string }[]>`select pg_get_functiondef(
    'public.apply_lesson_changes(jsonb)'::regprocedure) as body`;
  const parts = (row?.body ?? '').split(/\bfor update\b/);
  if (parts.length !== 2) throw new Error('apply_lesson_changes takes another number of locks');
  const unlocked = parts.join('').replace('public.apply_lesson_changes', 'pg_temp.apply_unlocked');
  await tx.unsafe(unlocked);
  return 'pg_temp.apply_unlocked';
}

/** The answers «as usual» that were written for the lesson, and the lessons in its place. */
export async function heard(sql: Sql, { lesson }: World) {
  const [row] = await sql<{ kept: number; given: number }[]>`select
    (select count(*)::int from public.audit_log
      where entity = 'lessons' and entity_id = ${lesson} and action = 'kept_in_leave') as kept,
    (select count(*)::int from public.lessons where rescheduled_from_id = ${lesson}) as given`;
  return row;
}
