import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../../support/core/rls';
import { lessonRow, moment, ruleRow, teacherRow } from '../../../support/teaching/lesson-rows';
import { seatRule } from '../../../support/teaching/seat-lessons';

// R-GRP-02, migration 20261229000800: v_series_lessons, the number of a lesson inside its series.

/** Writes a lesson of the rule at each of these moments. */
const lessonsOn = async (tx: Tx, o: { teacher: string; rule: string }, offsets: string[]) => {
  const written: string[] = [];
  for (const offset of offsets)
    written.push(await lessonRow(tx, { ...o, at: await moment(tx, offset) }));
  return written;
};

async function numbersIn(tx: Tx, series: string) {
  const rows = await tx<{ lesson_id: string; n: number }[]>`select lesson_id, n
    from public.v_series_lessons where series_id = ${series} order by n`;
  return rows.map((r) => [r.lesson_id, r.n]);
}

test.describe('the number of a lesson in its series', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('runs in the order of time; a cancelled or moved lesson has none', async () => {
    await rolledBack(async (tx) => {
      const teacher = await teacherRow(tx);
      const { id: rule, series } = await seatRule(tx, { teacher });
      const on = async (offset: string, status: string) =>
        lessonRow(tx, { rule, teacher, at: await moment(tx, offset), status });
      const fourth = await on('3 days', 'scheduled');
      const first = await on('-7 days', 'completed');
      await on('-6 days', 'cancelled_by_teacher');
      await on('-5 days', 'cancelled_by_admin');
      await on('-4 days', 'rescheduled');
      const second = await on('-3 days', 'no_show');
      const third = await on('-2 days', 'excused');
      expect(await numbersIn(tx, series)).toEqual([
        [first, 1],
        [second, 2],
        [third, 3],
        [fourth, 4],
      ]);
    });
  });

  test('two rules of one group share one row of numbers', async () => {
    await rolledBack(async (tx) => {
      const teacher = await teacherRow(tx);
      const { id: early, series } = await seatRule(tx, { teacher });
      const { id: late } = await seatRule(tx, { teacher, time: '20:00', series });
      const [one, three] = await lessonsOn(tx, { teacher, rule: early }, ['1 day', '3 days']);
      const [two, four] = await lessonsOn(tx, { teacher, rule: late }, ['2 days', '4 days']);
      expect(await numbersIn(tx, series)).toEqual([
        [one, 1],
        [two, 2],
        [three, 3],
        [four, 4],
      ]);
    });
  });

  test('every group begins at 1, and a private lesson is in no series', async () => {
    await rolledBack(async (tx) => {
      const teacher = await teacherRow(tx);
      const [a, b] = [await seatRule(tx, { teacher }), await seatRule(tx, { teacher })];
      const own = await ruleRow(tx, { teacher });
      const [ofA] = await lessonsOn(tx, { teacher, rule: a.id }, ['1 day']);
      const [ofB] = await lessonsOn(tx, { teacher, rule: b.id }, ['2 days']);
      const privates = await lessonsOn(tx, { teacher, rule: own }, ['3 days']);
      expect(await numbersIn(tx, a.series)).toEqual([[ofA, 1]]);
      expect(await numbersIn(tx, b.series)).toEqual([[ofB, 1]]);
      const listed = await tx`select 1 from public.v_series_lessons
        where lesson_id in ${tx(privates)}`;
      expect([...listed]).toEqual([]);
    });
  });
});
