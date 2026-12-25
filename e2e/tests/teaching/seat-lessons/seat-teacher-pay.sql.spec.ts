import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../../support/core/rls';
import { earningOf } from '../../../support/finance/earnings';
import { setSettingTx } from '../../../support/finance/pay-rule';
import { childRow, lessonRow, moment, teacherRow } from '../../../support/teaching/lesson-rows';
import {
  everyOrder,
  reportedLesson,
  seatRule,
  submitReport,
  undone,
} from '../../../support/teaching/seat-lessons';

// R-GRP-07 and R-PAY-02, migration 20261229000840: the pay of a group lesson. The teacher's rate
// for 45 minutes is 70.

/** A group lesson with three children, held or not, under this pay. */
async function groupLesson(
  tx: Tx,
  pay: { payFixed?: number; payHead?: number },
  status = 'completed',
) {
  const teacher = await teacherRow(tx, { rate45: 70 });
  const children = [await childRow(tx), await childRow(tx), await childRow(tx)];
  const { id: rule } = await seatRule(tx, { teacher, ...pay });
  const at = await moment(tx, '-1 day');
  const lesson = await lessonRow(tx, { rule, teacher, at, children });
  await tx`update public.lessons set status = ${status} where id = ${lesson}`;
  return { lesson, children };
}

test.describe('the pay of a group lesson', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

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

  test('a sum per child counts nobody of another lesson of the group', async () => {
    await rolledBack(async (tx) => {
      const teacher = await teacherRow(tx, { rate45: 70 });
      const { id: rule } = await seatRule(tx, { teacher, payHead: 2_500 });
      const children = [await childRow(tx), await childRow(tx), await childRow(tx)];
      const held = async (offset: string, came: string[]) => {
        const at = await moment(tx, offset);
        return lessonRow(tx, { rule, teacher, at, children: came });
      };
      const [full, small] = [
        await held('-2 days', children),
        await held('-1 day', children.slice(2)),
      ];
      await tx`update public.lessons set status = 'completed' where id in (${full}, ${small})`;
      expect(await earningOf(tx, full)).toMatchObject({ amount: '75.00' });
      expect(await earningOf(tx, small)).toMatchObject({ amount: '25.00' });
    });
  });

  test('one late, one away, one excused: the same pay in every order, late paid or not', async () => {
    await rolledBack(async (tx) => {
      const teacher = await teacherRow(tx, { rate45: 70 });
      const { id: rule } = await seatRule(tx, { teacher, payFixed: 12_050 });
      const children = [await childRow(tx), await childRow(tx), await childRow(tx)];
      const lesson = await reportedLesson(tx, { teacher, rule, children });
      const reports = [
        { lesson, of: 0, attendance: 'late' },
        { lesson, of: 1, attendance: 'absent' },
        { lesson, of: 2, attendance: 'excused' },
      ] as const;
      for (const latePays of [false, true]) {
        await setSettingTx(tx, 'payout_count_late', latePays);
        for (const order of everyOrder(reports)) {
          const pays = await undone(tx, async (sp) => {
            for (const report of order) await submitReport(sp, report);
            return earningOf(sp, lesson.id);
          });
          expect(pays, order.map((r) => r.attendance).join()).toMatchObject({ amount: '120.50' });
        }
      }
    });
  });

  test('given to another teacher it is worked out again until it is paid', async () => {
    await rolledBack(async (tx) => {
      const { lesson, children } = await groupLesson(tx, { payHead: 2_500 });
      const give = async () => {
        const teacher = await teacherRow(tx, { rate45: 70 });
        await tx`update public.lessons set teacher_id = ${teacher} where id = ${lesson}`;
        await tx`select public.sync_teacher_earning(${lesson})`;
        const [row] = await tx<{ hers: boolean; amount: string }[]>`select
          teacher_id = ${teacher} as hers, amount::text from public.teacher_session_earnings
          where lesson_id = ${lesson}`;
        return row;
      };
      await tx`delete from public.lesson_students
        where lesson_id = ${lesson} and student_id = ${children[0] ?? ''}`;
      expect(await give()).toEqual({ hers: true, amount: '50.00' });
      await tx`update public.teacher_session_earnings set paid_amount = amount, status = 'paid'
        where lesson_id = ${lesson}`;
      expect(await give()).toEqual({ hers: false, amount: '50.00' });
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
