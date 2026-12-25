import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../../support/core/rls';
import { earningId, pay } from '../../../support/finance/earnings';
import { lessonRow, moment, teacherRow } from '../../../support/teaching/lesson-rows';

// sync_teacher_earning(lesson) once the money is out: a fully paid earning is history, whatever
// becomes of its lesson. One paid in part is followed here to another teacher and to a shorter
// lesson; a longer one and one that no longer counts are in finance/teacher-earnings.sql.spec.ts.

/** The whole earning as it stands. */
async function earningRow(tx: Tx, lesson: string) {
  const [row] = await tx<{ e: Record<string, unknown> }[]>`select to_jsonb(e) as e
    from public.teacher_session_earnings e where e.lesson_id = ${lesson}`;
  return row?.e;
}

/** A held lesson that is worth 70 to its teacher, who was paid all of it or a part. */
async function paidLesson(tx: Tx, amount = 70) {
  const teacher = await teacherRow(tx, { rate30: 50, rate45: 70 });
  const at = await moment(tx, '-3 days');
  const lesson = await lessonRow(tx, { teacher, at, status: 'completed' });
  const items = [{ earning_id: await earningId(tx, lesson), amount }];
  await pay(tx, { teacher, amount, items });
  return { teacher, lesson };
}

test.describe('a lesson its teacher was paid for', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('given to another teacher the money stays with the one who was paid', async () => {
    await rolledBack(async (tx) => {
      const { teacher, lesson } = await paidLesson(tx);
      const paid = await earningRow(tx, lesson);
      expect(paid).toMatchObject({ teacher_id: teacher, amount: 70, paid_amount: 70 });
      expect(paid).toMatchObject({ status: 'paid' });
      for (const next of [await teacherRow(tx, { rate45: 80 }), await teacherRow(tx)]) {
        await tx`update public.lessons set teacher_id = ${next} where id = ${lesson}`;
        expect(await earningRow(tx, lesson)).toEqual(paid);
      }
    });
  });

  // Today's behaviour, written down and not wished for: the money the first teacher got is counted
  // as the second one's, who is owed the rest of the own rate only.
  test('paid in part and given to another teacher the earning goes along, the money in it', async () => {
    await rolledBack(async (tx) => {
      const { lesson } = await paidLesson(tx, 30);
      const next = await teacherRow(tx, { rate45: 80 });
      await tx`update public.lessons set teacher_id = ${next} where id = ${lesson}`;
      const moved = { teacher_id: next, amount: 80, paid_amount: 30, status: 'partially_paid' };
      expect(await earningRow(tx, lesson)).toMatchObject(moved);
    });
  });

  test('paid in part, then as short as what was paid, it is paid in full', async () => {
    await rolledBack(async (tx) => {
      for (const [amount, status] of [
        [30, 'partially_paid'],
        [50, 'paid'],
      ] as const) {
        const { lesson } = await paidLesson(tx, amount);
        expect(await earningRow(tx, lesson)).toMatchObject({ status: 'partially_paid' });
        await tx`update public.lessons set ends_at = starts_at + interval '30 minutes'
          where id = ${lesson}`;
        const short = { minutes: 30, amount: 50, paid_amount: amount, status };
        expect(await earningRow(tx, lesson)).toMatchObject(short);
      }
    });
  });

  test('paid in part and given to a teacher without a rate it is closed with what was paid', async () => {
    await rolledBack(async (tx) => {
      const { teacher, lesson } = await paidLesson(tx, 30);
      const next = await teacherRow(tx);
      await tx`update public.lessons set teacher_id = ${next} where id = ${lesson}`;
      const closed = { teacher_id: teacher, amount: 30, paid_amount: 30, status: 'paid' };
      expect(await earningRow(tx, lesson)).toMatchObject(closed);
    });
  });

  test('no longer counted the earning stays as it was paid', async () => {
    await rolledBack(async (tx) => {
      const { lesson } = await paidLesson(tx);
      const paid = await earningRow(tx, lesson);
      for (const status of ['excused', 'cancelled_by_admin', 'scheduled', 'completed']) {
        await tx`update public.lessons set status = ${status}::public.lesson_status
          where id = ${lesson}`;
        expect(await earningRow(tx, lesson), status).toEqual(paid);
      }
    });
  });
});
