import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../../support/core/rls';
import { earningId, earningOf } from '../../../support/finance/earnings';
import {
  childRow,
  lessonRow,
  lessonStatuses,
  moment,
  ruleRow,
  teacherRow,
} from '../../../support/teaching/lesson-rows';

// sync_teacher_earning(lesson) by itself: a lesson is worth one rate of its teacher. Payments and
// corrections are in finance/teacher-earnings.sql.spec.ts and finance/pay-rule.sql.spec.ts.

const SWITCHES = ['payout_count_late', 'payout_count_no_show', 'payout_count_trials'];

const setSwitches = (tx: Tx, on: boolean) =>
  tx`update public.settings set value = ${tx.json(on)} where key = any(${SWITCHES}::text[])`;

const sync = (tx: Tx, lesson: string) => tx`select public.sync_teacher_earning(${lesson})`;

const rated = (tx: Tx) => teacherRow(tx, { rate30: 50, rate45: 70, rate60: 90 });

test.describe('what a teacher earns with a lesson', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('one rate for the lesson, however many children are on it', async () => {
    await rolledBack(async (tx) => {
      const teacher = await rated(tx);
      const held = async (children: string[]) =>
        lessonRow(tx, { teacher, at: await moment(tx, '-3 days'), status: 'completed', children });
      const [a, b, c] = [await childRow(tx), await childRow(tx), await childRow(tx)];
      for (const children of [[], [a], [a, b, c]])
        expect(await earningOf(tx, await held(children))).toMatchObject({
          minutes: 45,
          amount: '70.00',
          status: 'earned',
        });
    });
  });

  test('asked again it keeps the row, and writes it when it is missing', async () => {
    await rolledBack(async (tx) => {
      const at = await moment(tx, '-3 days');
      const lesson = await lessonRow(tx, { teacher: await rated(tx), at, status: 'completed' });
      const first = await earningId(tx, lesson);
      await sync(tx, lesson);
      expect(await earningId(tx, lesson)).toBe(first);
      await tx`delete from public.teacher_session_earnings where id = ${first}`;
      expect(await earningOf(tx, lesson)).toBeUndefined();
      await sync(tx, lesson);
      expect(await earningOf(tx, lesson)).toMatchObject({ minutes: 45, amount: '70.00' });
    });
  });

  test('a held lesson is paid; late, missed and trial lessons only by their switch', async () => {
    await rolledBack(async (tx) => {
      const teacher = await rated(tx);
      const trial = await ruleRow(tx, { teacher, package: 'trial' });
      const paid = async () => {
        const at = await moment(tx, '-3 days');
        const names: string[] = [];
        for (const status of await lessonStatuses(tx))
          if (await earningOf(tx, await lessonRow(tx, { teacher, at, status }))) names.push(status);
        return names.sort();
      };
      const trialPaid = async (offset: string) => {
        const at = await moment(tx, offset);
        const lesson = await lessonRow(tx, { teacher, at, status: 'completed', rule: trial });
        return (await earningOf(tx, lesson)) !== undefined;
      };
      await setSwitches(tx, false);
      expect(await paid()).toEqual(['completed']);
      expect(await trialPaid('-3 days')).toBe(false);
      await setSwitches(tx, true);
      expect(await paid()).toEqual(['completed', 'late', 'no_show']);
      expect(await trialPaid('-5 days')).toBe(true);
    });
  });

  test('a lesson of a course, an instant one and a make-up are paid alike', async () => {
    await rolledBack(async (tx) => {
      const [teacher, child] = [await rated(tx), await childRow(tx)];
      const at = await moment(tx, '-3 days');
      const missed = await lessonRow(tx, { teacher, at, status: 'excused', children: [child] });
      const kinds = [
        { rule: await ruleRow(tx, { teacher }) },
        { rule: await ruleRow(tx, { teacher, package: '8' }) },
        { instant: true },
        { makeupOf: { lesson: missed, child } },
      ];
      for (const kind of kinds) {
        const lesson = await lessonRow(tx, { teacher, at, status: 'completed', ...kind });
        expect(await earningOf(tx, lesson)).toMatchObject({ amount: '70.00' });
      }
      expect(await earningOf(tx, missed)).toBeUndefined();
    });
  });

  test('given to another teacher it takes that rate; without a rate it earns nothing', async () => {
    await rolledBack(async (tx) => {
      const at = await moment(tx, '-3 days');
      const lesson = await lessonRow(tx, { teacher: await rated(tx), at, status: 'completed' });
      const give = (to: string) =>
        tx`update public.lessons set teacher_id = ${to} where id = ${lesson}`;
      await give(await teacherRow(tx, { rate45: 80 }));
      expect(await earningOf(tx, lesson)).toMatchObject({ rate: '80.00', amount: '80.00' });
      await give(await teacherRow(tx));
      expect(await earningOf(tx, lesson)).toBeUndefined();
    });
  });
});
