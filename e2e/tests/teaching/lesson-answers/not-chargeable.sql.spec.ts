import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../../support/core/rls';
import { childRow, lessonRow, moment, teacherRow } from '../../../support/teaching/lesson-rows';

// Trigger lesson_students_instant_not_chargeable: a lesson started on the spot never uses up a
// lesson of the package, whoever writes the mark.

const marksOf = async (tx: Tx, lesson: string) =>
  (
    await tx<{ chargeable: boolean }[]>`select chargeable from public.lesson_students
      where lesson_id = ${lesson}`
  ).map((r) => r.chargeable);

const mark = (tx: Tx, o: { lesson: string; chargeable: boolean }) =>
  tx`update public.lesson_students set chargeable = ${o.chargeable} where lesson_id = ${o.lesson}`;

async function lessonOfTwo(tx: Tx, instant: boolean): Promise<string> {
  const children = [await childRow(tx), await childRow(tx)];
  const at = await moment(tx, '1 hour');
  return lessonRow(tx, { teacher: await teacherRow(tx), at, instant, children });
}

test.describe('the mark that a lesson uses up a package', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('an instant lesson is written without it and refuses it later', async () => {
    await rolledBack(async (tx) => {
      const lesson = await lessonOfTwo(tx, true);
      expect(await marksOf(tx, lesson)).toEqual([false, false]);
      await mark(tx, { lesson, chargeable: true });
      expect(await marksOf(tx, lesson)).toEqual([false, false]);
    });
  });

  test('any other lesson has it from the start and keeps what is written', async () => {
    await rolledBack(async (tx) => {
      const lesson = await lessonOfTwo(tx, false);
      expect(await marksOf(tx, lesson)).toEqual([true, true]);
      await mark(tx, { lesson, chargeable: false });
      expect(await marksOf(tx, lesson)).toEqual([false, false]);
      await mark(tx, { lesson, chargeable: true });
      expect(await marksOf(tx, lesson)).toEqual([true, true]);
    });
  });
});
