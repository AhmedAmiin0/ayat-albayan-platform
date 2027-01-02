import { expect, test } from '@playwright/test';
import { family, rolledBack, type Tx } from '../../support/core/rls';
import { BASE, HOUR, iso, MIN } from '../../support/edit-time';
import { refusal, teacher } from '../../support/people/hr';
import { undecidedOf } from '../../support/teaching/leave-answers';
import { submitReport } from '../../support/teaching/seat-lessons';
import { cancelInLeave, twoFamilies } from '../../support/teaching/shared-lessons';
import { keepInLeave, leave, lessonAt, openLeaves } from '../../support/teaching/stand-in';

// «As usual» counts for the hour and the days it was given for (docs/83-hr.md §5.2), by the same
// words in keep_lesson_in_leave, leaves_with_open_lessons and lessons_undecided_in_leave. Rolled
// back; database only.

const DAY = 24 * HOUR;

/** One lesson of 45 minutes at BASE, in a leave with these days, answered «as usual». */
async function answered(tx: Tx, days: { from: number; to: number }) {
  const id = await teacher(tx, { name: 'معلمة في إجازة' });
  const student = await family(tx, { phone: '+966500000135', teacherId: id });
  const off = await leave(tx, { teacher: id, ...days });
  const lesson = await lessonAt(tx, { teacher: id, at: BASE, student });
  const keep = () => keepInLeave(tx, { lesson, leave: off });
  expect(await keep()).toBe('kept');
  /** Whether it is asked about: the list and the job must say the same. */
  const isAsked = async () => {
    const listed = (await openLeaves(tx, { teachers: [id] })).flatMap((row) => row.lessons);
    expect(await undecidedOf(tx, [lesson])).toEqual(listed);
    return listed.includes(lesson);
  };
  const change = ({ from, to }: { from: number; to: number }) =>
    tx`update public.teacher_time_off set starts_at = ${iso(from)}, ends_at = ${iso(to)}
      where id = ${off}`;
  const moveTo = (at: number) =>
    tx`update public.lessons set starts_at = ${iso(at)}, ends_at = ${iso(at + 45 * MIN)}
      where id = ${lesson}`;
  expect(await isAsked()).toBe(false);
  return { keep, isAsked, change, moveTo };
}

test.describe('a lesson of a leave answered «as usual»', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('is asked again when the leave grows over more of it, at either end', async () => {
    await rolledBack(async (tx) => {
      const { keep, isAsked, change } = await answered(tx, {
        from: BASE + 30 * MIN,
        to: BASE + DAY,
      });
      await change({ from: BASE - DAY, to: BASE + DAY });
      expect(await isAsked()).toBe(true);
      expect([await keep(), await isAsked(), await keep()]).toEqual(['kept', false, 'already']);
    });
    await rolledBack(async (tx) => {
      const { isAsked, change } = await answered(tx, { from: BASE - DAY, to: BASE + 15 * MIN });
      await change({ from: BASE - DAY, to: BASE + 16 * MIN });
      expect(await isAsked()).toBe(true);
    });
  });

  test('is not asked again when the leave is shorter, or changes at its far end', async () => {
    await rolledBack(async (tx) => {
      const { keep, isAsked, change } = await answered(tx, { from: BASE - DAY, to: BASE + DAY });
      const changes = [
        { from: BASE + 10 * MIN, to: BASE + DAY },
        { from: BASE - DAY, to: BASE + 10 * MIN },
        { from: BASE - DAY, to: BASE + 9 * DAY },
        { from: BASE - 5 * DAY, to: BASE + DAY },
      ];
      for (const days of changes) {
        await change(days);
        expect(await isAsked(), JSON.stringify(days)).toBe(false);
      }
      expect(await keep()).toBe('already');
    });
  });

  test('is asked again at another hour, and not once it is back at its own', async () => {
    await rolledBack(async (tx) => {
      const { isAsked, moveTo } = await answered(tx, { from: BASE - DAY, to: BASE + DAY });
      await moveTo(BASE + HOUR);
      expect(await isAsked()).toBe(true);
      await moveTo(BASE);
      expect(await isAsked()).toBe(false);
    });
  });

  test('with a sent report it takes no answer, and cannot be cancelled out of the leave', async () => {
    await rolledBack(async (tx) => {
      const families = await twoFamilies(tx);
      const now = Date.now();
      const days = { from: now - DAY, to: now + DAY };
      const off = await leave(tx, { teacher: families.teacher, ...days });
      await submitReport(tx, { lesson: families.lesson, of: 0, attendance: 'absent' });
      const lesson = families.lesson.id;
      expect(await keepInLeave(tx, { lesson, leave: off })).toBe('closed');
      expect(await refusal(tx, () => cancelInLeave(tx, families, off))).toBe('leave_decided');
      expect(await undecidedOf(tx, [lesson])).toEqual([]);
    });
  });
});
