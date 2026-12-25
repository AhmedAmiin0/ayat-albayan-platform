import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../../support/core/rls';
import {
  childRow,
  dayAt,
  lessonRow,
  lessonRun,
  openPackageStatuses,
  packageBalance,
  packageRow,
  teacherRow,
} from '../../../support/teaching/lesson-rows';

// v_subscription_balance: which package of a child fills first, and from which day on the booked
// lessons count. Two packages of a child differ in their total, so a change of places shows.

/** Rows of one transaction share now(): the day a package was recorded is set by hand. */
const recorded = (tx: Tx, o: { id: string; daysAgo: number }) =>
  tx`update public.subscriptions set created_at = now() - make_interval(days => ${o.daysAgo}::int)
    where id = ${o.id}`;

/** Two held lessons fill `first` (2 lessons); the third goes to `second`. */
const FIRST = { used: 2, remaining: 0, last: false };
const SECOND = { used: 1, last: true, ended: null };

test.describe('the order and the first day of packages', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('of two that begin on the same day the one recorded first fills first', async () => {
    await rolledBack(async (tx) => {
      const child = await childRow(tx);
      const small = await packageRow(tx, { child, startsIn: -30, total: 2 });
      const large = await packageRow(tx, { child, startsIn: -30, total: 5 });
      const held = await lessonRun(tx, { child, from: -20, count: 3, status: 'completed' });
      await recorded(tx, { id: small, daysAgo: 9 });
      expect(await packageBalance(tx, small)).toMatchObject({ ...FIRST, ended: held[1] });
      expect(await packageBalance(tx, large)).toMatchObject({ ...SECOND, remaining: 4 });
      await recorded(tx, { id: large, daysAgo: 10 });
      expect(await packageBalance(tx, large)).toMatchObject({
        used: 3,
        remaining: 2,
        last: false,
        ended: null,
      });
      expect(await packageBalance(tx, small)).toMatchObject({ used: 0, remaining: 2, last: true });
    });
  });

  test('the package that begins first fills first, whenever it was recorded', async () => {
    await rolledBack(async (tx) => {
      const child = await childRow(tx);
      const early = await packageRow(tx, { child, startsIn: -30, total: 2 });
      const late = await packageRow(tx, { child, startsIn: -15, total: 5 });
      const held = await lessonRun(tx, { child, from: -25, count: 3, status: 'completed' });
      for (const [earlyAgo, lateAgo] of [
        [1, 40],
        [40, 1],
      ] as const) {
        await recorded(tx, { id: early, daysAgo: earlyAgo });
        await recorded(tx, { id: late, daysAgo: lateAgo });
        expect(await packageBalance(tx, early)).toMatchObject({ ...FIRST, ended: held[1] });
        expect(await packageBalance(tx, late)).toMatchObject({ ...SECOND, remaining: 4 });
      }
    });
  });

  test('the status of a package changes nothing, as long as it is not cancelled', async () => {
    await rolledBack(async (tx) => {
      const statuses = await openPackageStatuses(tx);
      expect(statuses).toEqual(expect.arrayContaining(['active', 'expired', 'unpaid']));
      for (const status of statuses) {
        const child = await childRow(tx);
        const first = await packageRow(tx, { child, startsIn: -60, total: 2, status });
        const second = await packageRow(tx, { child, startsIn: -30, total: 4, status });
        const run = { child, count: 3 };
        const held = await lessonRun(tx, { ...run, from: -50, status: 'completed' });
        const booked = await lessonRun(tx, { ...run, from: 1, status: 'scheduled' });
        expect(await packageBalance(tx, first), status).toEqual({
          ...FIRST,
          ended: held[1],
          projected: null,
        });
        expect(await packageBalance(tx, second), status).toEqual({
          ...SECOND,
          remaining: 3,
          projected: booked[2],
        });
      }
    });
  });

  test('what is booked before the first package, on the clock of the child, does not count', async () => {
    await rolledBack(async (tx) => {
      const teacher = await teacherRow(tx);
      const [near, far] = [await childRow(tx), await childRow(tx, { tz: 'America/New_York' })];
      const book = async (day: number, time: string) => {
        const at = await dayAt(tx, { day, time });
        await lessonRow(tx, { teacher, at, children: [near, far] });
        return at;
      };
      const endOf = async (child: string) =>
        packageBalance(tx, await packageRow(tx, { child, startsIn: 5, total: 2 }));
      await book(1, '17:00');
      await book(4, '23:30');
      await book(5, '00:30');
      const secondNear = await book(5, '06:30');
      await book(5, '08:30');
      const secondFar = await book(8, '17:00');
      expect(await endOf(near)).toMatchObject({ used: 0, projected: secondNear });
      expect(await endOf(far)).toMatchObject({ used: 0, projected: secondFar });
    });
  });

  // Today's behaviour: one day for all packages, so a lesson before the next package can end it.
  test('the next package counts from the day of the first, unless that was cancelled unused', async () => {
    await rolledBack(async (tx) => {
      const cancelled = { total: 8, status: 'cancelled' };
      const firsts = [
        { first: { total: 2, status: 'expired' }, end: 1 },
        { first: { ...cancelled, cancelKind: 'stopped' as const, usedAtStop: 2 }, end: 1 },
        { first: { ...cancelled, cancelKind: 'unused' as const }, end: 2 },
      ];
      for (const { first, end } of firsts) {
        const child = await childRow(tx);
        await packageRow(tx, { child, startsIn: -30, ...first });
        const next = await packageRow(tx, { child, startsIn: 2, total: 2 });
        await lessonRun(tx, { child, from: -20, count: 2, status: 'completed' });
        const booked = await lessonRun(tx, { child, from: 1, count: 3, status: 'scheduled' });
        const answer = { used: 0, projected: booked[end] };
        expect(await packageBalance(tx, next), JSON.stringify(first)).toMatchObject(answer);
      }
    });
  });
});
