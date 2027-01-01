import { expect, test } from '@playwright/test';
import { rolledBack } from '../../../support/core/rls';
import { RIYADH } from '../../../support/finance/month-edges';
import { riyadhDay } from '../../../support/teaching/course-start-back';
import { BEHIND, later, move } from '../../../support/teaching/course-start-move';
import { dayAt, lessonRow, ruleRow, teacherRow } from '../../../support/teaching/lesson-rows';

// move_course_start and the lessons between the new and the old first day of a package.

const HELD = ['completed', 'late', 'no_show', 'excused'];
const NOT_HELD = ['scheduled', 'cancelled_by_admin'];

test.describe('a package that begins earlier than lessons already held', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a lesson held in between stops it, by the day on the clock of the child', async () => {
    await rolledBack(async (tx) => {
      const teacher = await teacherRow(tx);
      const answer = async (day: number, time: string) => {
        const { child, sub } = await later(tx, BEHIND);
        const at = await dayAt(tx, { day, time, tz: RIYADH });
        await lessonRow(tx, { teacher, at, status: 'completed', children: [child] });
        return move(tx, { sub, to: await riyadhDay(tx, 5) });
      };
      expect(await answer(5, '00:30')).toBe('ok');
      expect(await answer(5, '01:00')).toBe('starts_before_subscription');
      expect(await answer(10, '00:30')).toBe('starts_before_subscription');
    });
  });

  test('a trial, a make-up, an instant or a free lesson does not stop it', async () => {
    await rolledBack(async (tx) => {
      const teacher = await teacherRow(tx);
      const trial = await ruleRow(tx, { teacher, package: 'trial' });
      const at = await dayAt(tx, { day: 7, time: '17:00' });
      const status = 'completed';
      const answer = async (more: (child: string) => Promise<object>) => {
        const { child, sub } = await later(tx);
        const own = { teacher, at, status, children: [child], ...(await more(child)) };
        const lesson = await lessonRow(tx, own);
        return { lesson, sub, moved: () => riyadhDay(tx, 5).then((to) => move(tx, { sub, to })) };
      };
      const plain = await answer(async () => ({}));
      expect(await plain.moved()).toBe('starts_before_subscription');
      await tx`update public.lesson_students set chargeable = false
        where lesson_id = ${plain.lesson}`;
      expect(await plain.moved()).toBe('ok');
      expect(await (await answer(async () => ({ rule: trial }))).moved()).toBe('ok');
      expect(await (await answer(async () => ({ instant: true }))).moved()).toBe('ok');
      const makeup = await answer(async (child) => {
        const missed = await dayAt(tx, { day: -20, time: '17:00' });
        const lesson = await lessonRow(tx, { teacher, at: missed, children: [child] });
        return { makeupOf: { lesson, child } };
      });
      expect(await makeup.moved()).toBe('ok');
    });
  });

  test('a missed or late lesson stops it like a held one, a coming or cancelled one does not', async () => {
    await rolledBack(async (tx) => {
      const teacher = await teacherRow(tx);
      const answers: [string, string | undefined][] = [];
      for (const [i, status] of [...HELD, ...NOT_HELD].entries()) {
        const at = await dayAt(tx, { day: 7, time: `${String(10 + i)}:00` });
        const { child, sub } = await later(tx);
        await lessonRow(tx, { teacher, at, status, children: [child] });
        answers.push([status, await move(tx, { sub, to: await riyadhDay(tx, 5) })]);
      }
      expect(answers).toEqual([
        ...HELD.map((status) => [status, 'starts_before_subscription']),
        ...NOT_HELD.map((status) => [status, 'ok']),
      ]);
    });
  });
});
