import { expect, test } from '@playwright/test';
import { rolledBack } from '../../../support/core/rls';
import type { Tx } from '../../../support/core/rls';
import { packageRow } from '../../../support/teaching/lesson-rows';
import {
  bookOwn,
  generated,
  groupWorld,
  leaveRest,
  pauseCourse,
  place,
  sharedWorld,
  toBook,
  type SharedWorld,
} from '../../../support/teaching/lesson-places';

// R-SCH-13, package_to_book (migration 20261230000120): packages of 8, three lessons ahead.

const ofAdded = (tx: Tx, w: SharedWorld) => toBook(tx, w.added, w.addedPackage);

/** The first two lessons are over and were held. */
const heldTwo = (tx: Tx, w: SharedWorld) => tx`update public.lessons
  set starts_at = starts_at - interval '21 days', ends_at = ends_at - interval '21 days',
      status = 'completed' where id in ${tx(w.lessons.slice(0, 2))}`;

test.describe('what is left to book of an added student’s package', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('6 of 8 ahead: 2; 8 ahead: none; more than it has: none', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      for (const days of [28, 35, 42]) await generated(tx, w.rule, days);
      await place(tx, w, { scope: 'remaining' });
      expect(await ofAdded(tx, w)).toBe(2);
      for (const days of [49, 56]) await generated(tx, w.rule, days);
      expect(await ofAdded(tx, w)).toBe(0);
      await generated(tx, w.rule, 63);
      expect(await ofAdded(tx, w)).toBe(0);
    });
  });

  test('2 held and taken off: 6, also on a rule without a package', async () => {
    for (const world of [sharedWorld, groupWorld])
      await rolledBack(async (tx) => {
        const w = await world(tx);
        if (world === sharedWorld) await place(tx, w, { scope: 'remaining' });
        await heldTwo(tx, w);
        await place(tx, w, leaveRest({ lesson: w.lessons[2] }));
        expect(await ofAdded(tx, w)).toBe(6);
      });
  });

  test('one lesson of a rule without a package counts as another’s too', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await tx`update public.schedule_rules set subscription_id = null where id = ${w.rule}`;
      await place(tx, w);
      expect(await ofAdded(tx, w)).toBe(7);
    });
  });

  test('the lessons a pause took away come back, so they are not to book', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w, { scope: 'remaining' });
      await pauseCourse(tx, w, 'added');
      expect(await ofAdded(tx, w)).toBe(5);
    });
  });

  test('a renewal bought early keeps its own: the earlier package pays first', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w, { scope: 'remaining' });
      const next = await packageRow(tx, { child: w.added, startsIn: 30, total: 8 });
      expect(await toBook(tx, w.added, next)).toBe(8);
      expect(await ofAdded(tx, w)).toBe(5);
    });
  });

  test('no count for a free place, the owner, an own course, nor before any place', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await bookOwn(tx, w, 'added');
      expect(await ofAdded(tx, w)).toBeNull();
      await place(tx, w, { scope: 'remaining', counted: false });
      expect(await ofAdded(tx, w)).toBeNull();
      expect(await toBook(tx, w.first, w.firstPackage)).toBeNull();
    });
  });
});
