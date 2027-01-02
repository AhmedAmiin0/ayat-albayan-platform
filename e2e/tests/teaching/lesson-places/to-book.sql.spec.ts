import { expect, test } from '@playwright/test';
import { rolledBack } from '../../../support/core/rls';
import type { Tx } from '../../../support/core/rls';
import { packageRow } from '../../../support/teaching/lesson-rows';
import {
  bookOwn,
  elsewhere,
  generated,
  groupWorld,
  leaveRest,
  pauseCourse,
  place,
  sharedWorld,
  toBook,
  type SharedWorld,
} from '../../../support/teaching/lesson-places';

// R-SCH-13, package_to_book and lessons_elsewhere (migration 20261230000120): packages of 8, three
// lessons ahead.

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

test.describe('the lessons of a package on another student’s course', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('held and ahead, never the own course’s, a free place nor an excused one', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await bookOwn(tx, w, 'added');
      expect(await elsewhere(tx, w.addedPackage)).toBe(0);
      await place(tx, w, { scope: 'remaining' });
      await heldTwo(tx, w);
      expect(await elsewhere(tx, w.addedPackage)).toBe(3);
      expect(await elsewhere(tx, w.firstPackage)).toBe(0);
      await tx`update public.lesson_students set chargeable = false
        where lesson_id = ${w.lessons[0]} and student_id = ${w.added}`;
      await tx`update public.lesson_students set counted = false
        where lesson_id = ${w.lessons[2]} and student_id = ${w.added}`;
      expect(await elsewhere(tx, w.addedPackage)).toBe(1);
    });
  });

  test('each lesson is of the package in whose days it lies', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w, { scope: 'remaining' });
      const next = await packageRow(tx, { child: w.added, startsIn: 10, total: 8 });
      expect(await elsewhere(tx, w.addedPackage)).toBe(1);
      expect(await elsewhere(tx, next)).toBe(2);
    });
  });

  test('before the first day it counts only once a change moves the start back', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w, { scope: 'remaining' });
      await tx`update public.subscriptions set starts_on = starts_on + 40
        where id = ${w.addedPackage}`;
      expect(await elsewhere(tx, w.addedPackage)).toBe(2);
      expect(await elsewhere(tx, w.addedPackage, 5)).toBe(3);
    });
  });

  test('a rule without a package: another’s for one lesson, not for who stands on it', async () => {
    await rolledBack(async (tx) => {
      const group = await groupWorld(tx);
      expect(await elsewhere(tx, group.addedPackage)).toBe(0);
      const w = await sharedWorld(tx);
      await tx`update public.schedule_rules set subscription_id = null where id = ${w.rule}`;
      await place(tx, w);
      expect(await elsewhere(tx, w.addedPackage)).toBe(1);
    });
  });
});
