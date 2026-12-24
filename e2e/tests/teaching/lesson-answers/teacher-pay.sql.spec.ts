import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../../support/core/rls';
import { earningId, earningOf } from '../../../support/finance/earnings';
import { setSettingTx } from '../../../support/finance/pay-rule';
import {
  childRow,
  lessonRow,
  lessonStatuses,
  moment,
  ruleRow,
  teacherRow,
  type LessonRow,
} from '../../../support/teaching/lesson-rows';

// sync_teacher_earning(lesson) by itself: a lesson is worth one rate of its teacher. Payments and
// corrections are in finance/teacher-earnings.sql.spec.ts and finance/pay-rule.sql.spec.ts.

const SWITCHES = {
  late: 'payout_count_late',
  no_show: 'payout_count_no_show',
  trial: 'payout_count_trials',
} as const;

const sync = (tx: Tx, lesson: string) => tx`select public.sync_teacher_earning(${lesson})`;

/** Whose money it is, and whether it stands on the day of the lesson. */
async function ownerOf(tx: Tx, lesson: string) {
  const [row] = await tx<{ teacher: string; onDay: boolean }[]>`select e.teacher_id as teacher,
      e.starts_at = l.starts_at as "onDay"
    from public.teacher_session_earnings e join public.lessons l on l.id = e.lesson_id
    where l.id = ${lesson}`;
  return row;
}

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

  test('a held lesson is paid; late, missed and trial lessons each by its own switch', async () => {
    await rolledBack(async (tx) => {
      const teacher = await rated(tx);
      const isPaid = async (lesson: Omit<LessonRow, 'teacher'>) =>
        (await earningOf(tx, await lessonRow(tx, { teacher, ...lesson }))) !== undefined;
      const paid = async () => {
        const at = await moment(tx, '-3 days');
        const names: string[] = [];
        for (const status of await lessonStatuses(tx))
          if (await isPaid({ at, status })) names.push(status);
        // A rule of its own each time: a rule holds one lesson a day.
        const rule = await ruleRow(tx, { teacher, package: 'trial' });
        if (await isPaid({ at, status: 'completed', rule })) names.push('trial');
        return names.sort();
      };
      for (const key of Object.values(SWITCHES)) await setSettingTx(tx, key, false);
      expect(await paid()).toEqual(['completed']);
      for (const [name, key] of Object.entries(SWITCHES)) {
        await setSettingTx(tx, key, true);
        expect(await paid(), key).toEqual(['completed', name].sort());
        await setSettingTx(tx, key, false);
      }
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

  test('moved to another day the money goes with the lesson', async () => {
    await rolledBack(async (tx) => {
      const [teacher, at] = [await rated(tx), await moment(tx, '-3 days')];
      const lesson = await lessonRow(tx, { teacher, at, status: 'completed' });
      await tx`update public.lessons set starts_at = starts_at - interval '1 day',
        ends_at = ends_at - interval '1 day' where id = ${lesson}`;
      await sync(tx, lesson);
      expect(await ownerOf(tx, lesson)).toEqual({ teacher, onDay: true });
      expect(await earningOf(tx, lesson)).toMatchObject({ amount: '70.00' });
    });
  });

  test('given to another teacher it takes that rate; without a rate it earns nothing', async () => {
    await rolledBack(async (tx) => {
      const at = await moment(tx, '-3 days');
      const lesson = await lessonRow(tx, { teacher: await rated(tx), at, status: 'completed' });
      const give = (to: string) =>
        tx`update public.lessons set teacher_id = ${to} where id = ${lesson}`;
      const next = await teacherRow(tx, { rate45: 80 });
      await give(next);
      expect(await earningOf(tx, lesson)).toMatchObject({ rate: '80.00', amount: '80.00' });
      expect(await ownerOf(tx, lesson)).toEqual({ teacher: next, onDay: true });
      await give(await teacherRow(tx));
      expect(await earningOf(tx, lesson)).toBeUndefined();
    });
  });
});
