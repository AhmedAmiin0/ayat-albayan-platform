import { expect, test } from '@playwright/test';
import { family, rolledBack, type Tx } from '../../support/core/rls';
import { BASE, HOUR, iso, MIN } from '../../support/edit-time';
import { refusal, teacher } from '../../support/people/hr';
import { undecidedOf } from '../../support/teaching/leave-answers';
import {
  keepInLeave,
  leave,
  lessonAt,
  moveLesson,
  openLeaves,
} from '../../support/teaching/stand-in';

// keep_lesson_in_leave (migration leaves_with_open_lessons, docs/83-hr.md §5.2): the answer
// «as usual» for one lesson of a leave. Rolled back; database only.

const DAY = 24 * HOUR;

/** A leave from BASE to BASE + 1 day and one booked lesson an hour into it. */
async function world(tx: Tx) {
  const id = await teacher(tx, { name: 'معلمة في إجازة' });
  const student = await family(tx, { phone: '+966500000133', teacherId: id });
  const off = await leave(tx, { teacher: id, from: BASE, to: BASE + DAY });
  const lesson = await lessonAt(tx, { teacher: id, at: BASE + HOUR, student });
  const answers = () => tx<{ leave: string; hour: Date; from: Date; to: Date }[]>`
    select after ->> 'time_off_id' as leave,
           (after ->> 'lesson_starts_at')::timestamptz as hour,
           (after ->> 'leave_starts_at')::timestamptz as from,
           (after ->> 'leave_ends_at')::timestamptz as to
      from public.audit_log
     where entity = 'lessons' and entity_id = ${lesson} and action = 'kept_in_leave'`;
  return { id, student, off, lesson, answers };
}

test.describe('a lesson of a leave kept as usual', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('leaves the list, and a second answer writes nothing', async () => {
    await rolledBack(async (tx) => {
      const { id, off, lesson, answers } = await world(tx);
      expect(await keepInLeave(tx, { lesson, leave: off })).toBe('kept');
      expect(await openLeaves(tx, { teachers: [id] })).toHaveLength(0);
      expect(await keepInLeave(tx, { lesson, leave: off })).toBe('already');
      const days = { from: new Date(BASE), to: new Date(BASE + DAY) };
      expect([...(await answers())]).toEqual([
        { leave: off, hour: new Date(BASE + HOUR), ...days },
      ]);
    });
  });

  test('refuses an answer for another hour than the lesson has, and writes nothing', async () => {
    await rolledBack(async (tx) => {
      const { off, lesson, answers } = await world(tx);
      await tx`update public.lessons set starts_at = ${iso(BASE + 2 * HOUR)},
          ends_at = ${iso(BASE + 2 * HOUR + 45 * MIN)} where id = ${lesson}`;
      expect(await keepInLeave(tx, { lesson, leave: off, seen: BASE + HOUR })).toBe('moved');
      expect(await answers()).toHaveLength(0);
      expect(await keepInLeave(tx, { lesson, leave: off, seen: BASE + 2 * HOUR })).toBe('kept');
      const again = await keepInLeave(tx, { lesson, leave: off, seen: BASE + 2 * HOUR });
      expect([again, (await answers()).length]).toEqual(['already', 1]);
    });
  });

  test('an app that names no hour is served', async () => {
    await rolledBack(async (tx) => {
      const { off, lesson } = await world(tx);
      const [row] = await tx<{ answer: string }[]>`
        select public.keep_lesson_in_leave(${lesson}, ${off}, null) as answer`;
      expect(row?.answer).toBe('kept');
    });
  });

  test('a lesson that has begun is answered too, and is the job’s again', async () => {
    await rolledBack(async (tx) => {
      const { id, student } = await world(tx);
      const today = await leave(tx, { teacher: id, from: Date.now() - DAY, to: Date.now() + HOUR });
      const begun = await lessonAt(tx, { teacher: id, at: Date.now() - 10 * MIN, student });
      expect(await undecidedOf(tx, [begun])).toEqual([begun]);
      expect(await keepInLeave(tx, { lesson: begun, leave: today })).toBe('kept');
      expect(await undecidedOf(tx, [begun])).toEqual([]);
    });
  });

  test('a stand-in from the page of the leave counts only while nobody answered', async () => {
    await rolledBack(async (tx) => {
      const { off, lesson } = await world(tx);
      const other = await teacher(tx, { name: 'معلمة أخرى' });
      const standIn = { lesson, fromStatus: 'scheduled', teacher: other, at: BASE + HOUR } as const;
      const give = (inLeave: string) => moveLesson(tx, { ...standIn, inLeave });
      const theirs = await leave(tx, { teacher: other, from: BASE, to: BASE + DAY });
      expect(await refusal(tx, () => give(theirs))).toContain('leave_decided');
      await give(off);
      expect(await keepInLeave(tx, { lesson, leave: off })).toBe('closed');
    });
    await rolledBack(async (tx) => {
      const { off, lesson } = await world(tx);
      const other = await teacher(tx, { name: 'معلمة أخرى' });
      await keepInLeave(tx, { lesson, leave: off });
      const standIn = { lesson, fromStatus: 'scheduled', teacher: other, at: BASE + HOUR } as const;
      const late = () => moveLesson(tx, { ...standIn, inLeave: off });
      expect(await refusal(tx, late)).toContain('leave_decided');
    });
  });

  test('refuses a lesson decided before, or of no such leave', async () => {
    await rolledBack(async (tx) => {
      const { off, lesson, answers } = await world(tx);
      const other = await teacher(tx, { name: 'معلمة أخرى' });
      const theirs = await leave(tx, { teacher: other, from: BASE, to: BASE + DAY });
      expect(await keepInLeave(tx, { lesson, leave: theirs })).toBe('not_in_leave');
      await moveLesson(tx, { lesson, fromStatus: 'scheduled', teacher: other, at: BASE + HOUR });
      expect(await keepInLeave(tx, { lesson, leave: off })).toBe('closed');
      expect(await answers()).toHaveLength(0);
    });
  });
});
