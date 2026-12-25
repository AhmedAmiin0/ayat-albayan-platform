import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../../support/core/rls';
import { earningId, pay } from '../../../support/finance/earnings';
import { lessonRow, moment, teacherRow } from '../../../support/teaching/lesson-rows';

// sync_teacher_earning(lesson) once the money is out: a fully paid earning is history, whatever
// becomes of its lesson. A lesson paid in part is in finance/teacher-earnings.sql.spec.ts.

/** The whole earning as it stands. */
async function earningRow(tx: Tx, lesson: string) {
  const [row] = await tx<{ e: Record<string, unknown> }[]>`select to_jsonb(e) as e
    from public.teacher_session_earnings e where e.lesson_id = ${lesson}`;
  return row?.e;
}

/** A held lesson whose teacher was paid all of it. */
async function paidLesson(tx: Tx) {
  const teacher = await teacherRow(tx, { rate45: 70 });
  const at = await moment(tx, '-3 days');
  const lesson = await lessonRow(tx, { teacher, at, status: 'completed' });
  const items = [{ earning_id: await earningId(tx, lesson), amount: 70 }];
  await pay(tx, { teacher, amount: 70, items });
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
