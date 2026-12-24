import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../../support/core/rls';
import { resetAbrar } from '../../../support/core/schedule';
import { earningOf, teacherWithRates } from '../../../support/finance/earnings';
import { childOf, lessonOn, seatRule } from '../../../support/teaching/seat-lessons';

// Migration 20261230000150: the pay of a group lesson. The teacher's rate for 45 minutes is 70.

const HOUR = 3_600_000;
const YESTERDAY = Math.floor(Date.now() / HOUR) * HOUR - 24 * HOUR;

/** A group lesson with three children, held or not, under this pay. */
async function groupLesson(
  tx: Tx,
  pay: { payFixed?: number; payHead?: number },
  status = 'completed',
) {
  const teacher = (await teacherWithRates(tx)).id;
  const children = [await childOf(tx), await childOf(tx), await childOf(tx)];
  const { id: rule } = await seatRule(tx, { teacher, ...pay });
  const lesson = await lessonOn(tx, {
    rule,
    teacher,
    at: YESTERDAY,
    children,
    status: 'scheduled',
  });
  await tx`update public.lessons set status = ${status} where id = ${lesson}`;
  return { lesson, children };
}

test.describe('the pay of a group lesson', () => {
  test.beforeEach(async () => {
    test.skip(test.info().project.name !== 'desktop', 'database only: one run');
    await resetAbrar();
  });

  test('a fixed sum wins over the rate of the teacher', async () => {
    await rolledBack(async (tx) => {
      const { lesson } = await groupLesson(tx, { payFixed: 12_050 });
      expect(await earningOf(tx, lesson)).toMatchObject({ minutes: 45, amount: '120.50' });
    });
  });

  test('a sum per child counts the children on the lesson and stays when one leaves later', async () => {
    await rolledBack(async (tx) => {
      const { lesson, children } = await groupLesson(tx, { payHead: 2_500 });
      expect(await earningOf(tx, lesson)).toMatchObject({ amount: '75.00' });
      await tx`delete from public.lesson_students where lesson_id = ${lesson} and student_id = ${children[0] ?? ''}`;
      await tx`select public.sync_teacher_earning(${lesson})`;
      expect(await earningOf(tx, lesson)).toMatchObject({ amount: '75.00' });
    });
  });

  test('without its own pay the group pays the rate, and a cancelled lesson pays nothing', async () => {
    await rolledBack(async (tx) => {
      const held = await groupLesson(tx, {});
      expect(await earningOf(tx, held.lesson)).toMatchObject({ amount: '70.00' });
    });
    await rolledBack(async (tx) => {
      const off = await groupLesson(tx, { payFixed: 12_050 }, 'cancelled_by_teacher');
      expect(await earningOf(tx, off.lesson)).toBeUndefined();
    });
  });
});
