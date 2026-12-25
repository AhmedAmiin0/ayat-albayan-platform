import { expect, test } from '@playwright/test';
import { family, rolledBack, type Tx } from '../../support/core/rls';
import { BASE, HOUR, MIN } from '../../support/edit-time';
import { teacher } from '../../support/people/hr';
import {
  keepInLeave,
  leave,
  lessonAt,
  moveLesson,
  openLeaves,
} from '../../support/teaching/stand-in';

// keep_lesson_in_leave (migration leaves_with_open_lessons, docs/81-hr.md §5.2): the answer
// «as usual» for one lesson of a leave. Rolled back; database only.

const DAY = 24 * HOUR;

/** A leave from BASE to BASE + 1 day and one booked lesson an hour into it. */
async function world(tx: Tx) {
  const id = await teacher(tx, { name: 'معلمة في إجازة' });
  const student = await family(tx, { phone: '+966500000133', teacherId: id });
  const off = await leave(tx, { teacher: id, from: BASE, to: BASE + DAY });
  const lesson = await lessonAt(tx, { teacher: id, at: BASE + HOUR, student });
  const answers = () => tx<{ after: { time_off_id: string } }[]>`select after from public.audit_log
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
      expect((await answers()).map((row) => row.after)).toEqual([{ time_off_id: off }]);
    });
  });

  test('refuses a lesson decided before, begun, or of no such leave', async () => {
    await rolledBack(async (tx) => {
      const { id, student, off, lesson, answers } = await world(tx);
      const other = await teacher(tx, { name: 'معلمة أخرى' });
      const theirs = await leave(tx, { teacher: other, from: BASE, to: BASE + DAY });
      expect(await keepInLeave(tx, { lesson, leave: theirs })).toBe('not_in_leave');
      const today = await leave(tx, { teacher: id, from: Date.now() - DAY, to: Date.now() + HOUR });
      const begun = await lessonAt(tx, { teacher: id, at: Date.now() - 10 * MIN, student });
      expect(await keepInLeave(tx, { lesson: begun, leave: today })).toBe('started');
      expect(await keepInLeave(tx, { lesson: begun, leave: off })).toBe('not_in_leave');
      await moveLesson(tx, { lesson, fromStatus: 'scheduled', teacher: other, at: BASE + HOUR });
      expect(await keepInLeave(tx, { lesson, leave: off })).toBe('closed');
      expect(await answers()).toHaveLength(0);
    });
  });
});
