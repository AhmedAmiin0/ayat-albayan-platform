import { expect, test } from '@playwright/test';
import { rolledBack } from '../../../support/core/rls';
import {
  childRow,
  lessonRow,
  type LessonRow,
  lessonRun,
  moment,
  packageBalance,
  packageRow,
  ruleRow,
  teacherRow,
} from '../../../support/teaching/lesson-rows';

// v_subscription_balance: what is used of each package of a child and what is left, when it was
// used up, and the booked lesson that will use it up.

test.describe('the balance of a package', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('lessons fill the first package, then the next; the booked ones say when it ends', async () => {
    await rolledBack(async (tx) => {
      const child = await childRow(tx);
      const first = await packageRow(tx, {
        child,
        startsIn: -60,
        total: 4,
        usedBefore: 1,
        status: 'expired',
      });
      const next = await packageRow(tx, { child, startsIn: -30, total: 4 });
      const held = await lessonRun(tx, { child, from: -50, count: 5, status: 'completed' });
      expect(await packageBalance(tx, next)).toMatchObject({
        used: 2,
        remaining: 2,
        projected: null,
      });
      const booked = await lessonRun(tx, { child, from: 1, count: 3, status: 'scheduled' });
      expect(await packageBalance(tx, first)).toEqual({
        used: 4,
        remaining: 0,
        last: false,
        ended: held[2],
        projected: null,
      });
      expect(await packageBalance(tx, next)).toEqual({
        used: 2,
        remaining: 2,
        last: true,
        ended: null,
        projected: booked[1],
      });
    });
  });

  test('only booked lessons that will use up the package say when it ends', async () => {
    await rolledBack(async (tx) => {
      const [teacher, child] = [await teacherRow(tx), await childRow(tx)];
      const only = await packageRow(tx, { child, startsIn: -30, total: 3 });
      const on = async (offset: string, lesson: Partial<LessonRow> = {}) =>
        lessonRow(tx, { teacher, at: await moment(tx, offset), children: [child], ...lesson });
      const missed = await on('-9 days', { status: 'no_show' });
      await on('-45 minutes', { status: 'scheduled' });
      const free = await on('1 day');
      await tx`update public.lesson_students set chargeable = false where lesson_id = ${free}`;
      await on('2 days', { rule: await ruleRow(tx, { teacher, package: 'trial' }) });
      await on('3 days', { makeupOf: { lesson: missed, child } });
      await on('4 days', { instant: true });
      await on('5 days', { status: 'cancelled_by_teacher' });
      await on('6 days', { status: 'confirmed' });
      const projected = await moment(tx, '6 days');
      expect(await packageBalance(tx, only)).toMatchObject({ used: 2, remaining: 1, projected });
    });
  });

  test('the last package takes what was held beyond its lessons', async () => {
    await rolledBack(async (tx) => {
      const child = await childRow(tx);
      const only = await packageRow(tx, { child, startsIn: -60, total: 4 });
      const held = await lessonRun(tx, { child, from: -50, count: 6, status: 'completed' });
      expect(await packageBalance(tx, only)).toEqual({
        used: 6,
        remaining: -2,
        last: true,
        ended: held[3],
        projected: null,
      });
    });
  });

  test('a stopped package keeps what it had used, one cancelled unused is not there', async () => {
    await rolledBack(async (tx) => {
      const child = await childRow(tx);
      const cancelled = { child, total: 8, status: 'cancelled' };
      const stopped = await packageRow(tx, {
        ...cancelled,
        startsIn: -60,
        cancelKind: 'stopped',
        usedAtStop: 2,
      });
      const unused = await packageRow(tx, { ...cancelled, startsIn: -40, cancelKind: 'unused' });
      const next = await packageRow(tx, { child, startsIn: -30, total: 4 });
      await lessonRun(tx, { child, from: -50, count: 3, status: 'completed' });
      expect(await packageBalance(tx, stopped)).toMatchObject({
        used: 2,
        remaining: 6,
        last: false,
      });
      expect(await packageBalance(tx, unused)).toBeUndefined();
      expect(await packageBalance(tx, next)).toMatchObject({ used: 1, remaining: 3, last: true });
    });
  });

  test('the lessons of one child never touch the package of another', async () => {
    await rolledBack(async (tx) => {
      const [child, other] = [await childRow(tx), await childRow(tx)];
      const theirs = await packageRow(tx, { child: other, startsIn: -60, total: 4 });
      await packageRow(tx, { child, startsIn: -60, total: 4 });
      await lessonRun(tx, { child, from: -50, count: 2, status: 'completed' });
      expect(await packageBalance(tx, theirs)).toMatchObject({
        used: 0,
        remaining: 4,
        ended: null,
      });
    });
  });
});
