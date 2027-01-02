import { expect, test } from '@playwright/test';
import { family, rolledBack, type Tx } from '../../support/core/rls';
import { BASE, HOUR, iso, MIN } from '../../support/edit-time';
import { teacher } from '../../support/people/hr';
import { keptAsUsual } from '../../support/teaching/leave-answers';
import { submitReport } from '../../support/teaching/seat-lessons';
import { twoFamilies } from '../../support/teaching/shared-lessons';
import { leave, lessonAt, openLeaves } from '../../support/teaching/stand-in';

// leaves_with_open_lessons (migration leaves_with_open_lessons, docs/83-hr.md §5.2): one row per
// leave with lessons that still need an answer. Rolled back; database only.

const DAY = 24 * HOUR;
const PHONE = '+966500000132';

/** A teacher and the booked lessons of one leave from BASE to BASE + 1 day. */
async function onLeave(tx: Tx) {
  const id = await teacher(tx, { name: 'معلمة في إجازة' });
  const student = await family(tx, { phone: PHONE, teacherId: id });
  const off = await leave(tx, { teacher: id, from: BASE, to: BASE + DAY });
  const lesson = (at: number, status?: 'confirmed' | 'cancelled_by_admin') =>
    lessonAt(tx, { teacher: id, at, status, student });
  const open = async () => (await openLeaves(tx, { teachers: [id] })).map((l) => l.lessons);
  return { id, student, off, lesson, open };
}

/** The leave of one whole day on the teacher's own calendar, and its two instants. */
async function dayOff(tx: Tx, input: { teacher: string; day: string; tz: string }) {
  await tx`update public.teachers set tz = ${input.tz} where id = ${input.teacher}`;
  const [row] = await tx<{ starts_at: Date; ends_at: Date }[]>`
    insert into public.teacher_time_off (teacher_id, starts_at, ends_at)
    select t.id, (${input.day}::date)::timestamp at time zone t.tz,
           (${input.day}::date + 1)::timestamp at time zone t.tz
      from public.teachers t where t.id = ${input.teacher}
    returning starts_at, ends_at`;
  if (!row) throw new Error('day off not written');
  return { from: row.starts_at.getTime(), to: row.ends_at.getTime() };
}

test.describe('leaves with open lessons', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a lesson is in a leave when they overlap at all; touching ends do not', async () => {
    await rolledBack(async (tx) => {
      const { id, off, lesson } = await onLeave(tx);
      await lesson(BASE - 45 * MIN);
      const across = await lesson(BASE + DAY - 10 * MIN, 'confirmed');
      const inside = await lesson(BASE + 2 * HOUR);
      const [row, ...others] = await openLeaves(tx, { teachers: [id] });
      expect(row).toEqual({
        leave: off,
        lessons: [inside, across],
        next_at: new Date(BASE + 2 * HOUR),
      });
      expect(others).toHaveLength(0);
      const early = await lesson(BASE - 5 * MIN);
      expect((await openLeaves(tx, { teachers: [id] }))[0]?.lessons[0]).toBe(early);
    });
  });

  test("the day ends at midnight in the teacher's zone, not in UTC", async () => {
    await rolledBack(async (tx) => {
      const id = await teacher(tx, { name: 'معلمة في نيويورك' });
      const day = iso(BASE).slice(0, 10);
      const { from, to } = await dayOff(tx, { teacher: id, day, tz: 'America/New_York' });
      expect(new Date(from).getUTCHours()).not.toBe(0);
      const student = await family(tx, { phone: PHONE, teacherId: id });
      const at = (ms: number) => lessonAt(tx, { teacher: id, at: ms, student });
      await at(from - 45 * MIN);
      const first = await at(from);
      const last = await at(to - 45 * MIN);
      await at(to);
      const [row] = await openLeaves(tx, { teachers: [id] });
      expect(row?.lessons).toEqual([first, last]);
    });
  });

  test('a lesson of two leaves is listed once, under the earlier', async () => {
    await rolledBack(async (tx) => {
      const { id, off, lesson } = await onLeave(tx);
      const early = await leave(tx, { teacher: id, from: BASE - DAY, to: BASE + 3 * HOUR });
      const both = await lesson(BASE + HOUR);
      const only = await lesson(BASE + 5 * HOUR);
      const rows = await openLeaves(tx, { teachers: [id] });
      expect(rows.map((r) => [r.leave, r.lessons])).toEqual([
        [early, [both]],
        [off, [only]],
      ]);
      const one = await openLeaves(tx, { teachers: [id], leave: off });
      expect(one.map((r) => r.lessons)).toEqual([[only]]);
    });
  });

  test('«as usual» takes it off the list until a leave is entered after the answer', async () => {
    await rolledBack(async (tx) => {
      const { id, off, lesson, open } = await onLeave(tx);
      await tx`update public.teacher_time_off set created_at = now() - interval '3 hours'
        where id = ${off}`;
      const kept = await lesson(BASE + HOUR);
      expect(await open()).toEqual([[kept]]);
      await keptAsUsual(tx, { lesson: kept, leave: off, hoursAgo: 4 });
      expect(await open()).toEqual([[kept]]);
      await keptAsUsual(tx, { lesson: kept, leave: off, hoursAgo: 2 });
      expect(await open()).toEqual([]);
      const later = await leave(tx, { teacher: id, from: BASE + HOUR, to: BASE + DAY });
      const rows = await openLeaves(tx, { teachers: [id] });
      expect(rows.map((r) => [r.leave, r.lessons])).toEqual([[later, [kept]]]);
    });
  });

  test('begun or ended, in a leave that is over too: on the list for 90 days', async () => {
    await rolledBack(async (tx) => {
      const { id, lesson, open } = await onLeave(tx);
      const now = Date.now();
      await leave(tx, { teacher: id, from: now - 96 * DAY, to: now - 89 * DAY });
      await lesson(now - 90 * DAY - 50 * MIN);
      const ended = await lesson(now - 90 * DAY + 10 * MIN);
      expect(await open()).toEqual([[ended]]);
      await leave(tx, { teacher: id, from: now - DAY, to: now + HOUR });
      const begun = await lesson(now - 10 * MIN);
      expect(await open()).toEqual([[ended], [begun]]);
    });
  });

  test('not open or without a student: out, and so is a leave with none left', async () => {
    await rolledBack(async (tx) => {
      const { id, off, lesson, open } = await onLeave(tx);
      await lesson(BASE + HOUR, 'cancelled_by_admin');
      await lessonAt(tx, { teacher: id, at: BASE + 2 * HOUR });
      expect(await open()).toEqual([]);
      expect(await openLeaves(tx, { teachers: [id], leave: off })).toHaveLength(0);
    });
  });

  test('a sent report decides the lesson, also while it waits for the other family', async () => {
    await rolledBack(async (tx) => {
      const { lesson, teacher: away } = await twoFamilies(tx);
      const now = Date.now();
      await leave(tx, { teacher: away, from: now - DAY, to: now + DAY });
      const open = async () => (await openLeaves(tx, { teachers: [away] })).map((l) => l.lessons);
      expect(await open()).toEqual([[lesson.id]]);
      await submitReport(tx, { lesson, of: 0, attendance: 'absent' });
      expect(await open()).toEqual([]);
    });
  });
});
