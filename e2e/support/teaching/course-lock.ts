import type postgres from 'postgres';
import { one } from '../sales/assistant';
import type { Tx } from '../core/rls';
import { book, dropRace, moveCourse, riyadhDay, tied } from './course-start-back';

// Helpers of e2e/tests/teaching/course-lock-order.sql.spec.ts (migration 20261229000400).

type Sql = ReturnType<typeof postgres>;
type Course = Parameters<typeof dropRace>[1];

/** Waits until `pid` waits on an advisory lock; false when it never does (5 s). */
export async function waitsOnAdvisory(watch: Sql, pid: number): Promise<boolean> {
  for (let i = 0; i < 200; i += 1) {
    const [w] = await watch<{ blocked: boolean }[]>`select exists (select 1 from pg_locks
      where pid = ${pid} and locktype = 'advisory' and not granted) as blocked`;
    if (w?.blocked) return true;
    await new Promise((r) => setTimeout(r, 25));
  }
  return false;
}

export async function grantedAdvisory(watch: Sql, pid: number): Promise<number> {
  return one(
    await watch<{ n: number }[]>`select count(*)::int as n from pg_locks
    where pid = ${pid} and locktype = 'advisory' and granted`,
  ).n;
}

export async function backendPid(sql: Sql): Promise<number> {
  return one(await sql<{ pid: number }[]>`select pg_backend_pid() as pid`).pid;
}

/** change_course of the package with no rule to end, as if it had no course yet. */
export async function emptyChange(tx: Tx, c: Course): Promise<void> {
  const day = await riyadhDay(tx, 330);
  const p = { ...moveCourse({ course: c, rule: c.sub, day, ended: day }), end_rules: [] };
  await tx`select public.change_course(${tx.json(p)})`;
}

/** A committed course on the package: one lesson 320 days ahead; returns its rule. */
export async function bookedCourse(db: Sql | Tx, c: Course): Promise<string> {
  return book(db, tied({ course: c, day: await riyadhDay(db, 320) }), c.actor);
}

/** change_course moving the course to 330 days ahead, its rule ending the day before. */
export async function moveLater(tx: Tx, c: Course, rule: string): Promise<void> {
  const [day, ended] = [await riyadhDay(tx, 330), await riyadhDay(tx, 329)];
  const p = moveCourse({ course: c, rule, day, ended });
  await tx`select public.change_course(${tx.json(p)})`;
}

/** course_pause_start from Riyadh today, open-ended: it begins at once. */
export async function pauseNow(db: Sql | Tx, c: Course): Promise<string> {
  const p = {
    student_id: c.student,
    from_date: await riyadhDay(db, 0),
    until_date: null,
    reason: 'اختبار ترتيب الأقفال',
    actor: c.actor,
  };
  return one(
    await db<{ r: { id: string } }[]>`select public.course_pause_start(
    ${db.json(p)}) as r`,
  ).r.id;
}

export async function resume(db: Sql | Tx, c: Course, pauseId: string): Promise<void> {
  const p = { pause_id: pauseId, actor: c.actor };
  await db`select public.course_pause_resume(${db.json(p)})`;
}

/** dropRace after the pauses of the race's student. */
export async function dropPaused(sql: Sql, c: Course): Promise<void> {
  await sql`delete from public.course_pause_lessons where pause_id in
    (select id from public.course_pauses where student_id = ${c.student})`;
  await sql`delete from public.course_pauses where student_id = ${c.student}`;
  await dropRace(sql, c);
}
