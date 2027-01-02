import { expect, test } from '@playwright/test';
import { rolledBack } from '../../../support/core/rls';
import { packageRow } from '../../../support/teaching/lesson-rows';
import {
  bookOwn,
  elsewhere,
  groupWorld,
  heldTwo,
  leaveRest,
  place,
  sharedWorld,
  toBook,
} from '../../../support/teaching/lesson-places';

// R-SCH-13, lessons_elsewhere (migration 20261230000120): packages of 8, three lessons ahead.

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

  test('the held ones still count once the student stands there again for free', async () => {
    await rolledBack(async (tx) => {
      const w = await groupWorld(tx);
      await heldTwo(tx, w);
      await place(tx, w, leaveRest({ lesson: w.lessons[2] }));
      await place(tx, w, { scope: 'remaining', lesson: w.lessons[2], counted: false });
      expect(await elsewhere(tx, w.addedPackage)).toBe(2);
      expect(await toBook(tx, w.added, w.addedPackage)).toBe(6);
    });
  });

  test('a start moved back before another package leaves that one its lessons', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w, { scope: 'remaining' });
      await tx`update public.subscriptions set starts_on = starts_on + 35
        where id = ${w.addedPackage}`;
      const later = await packageRow(tx, { child: w.added, startsIn: 60, total: 8 });
      expect(await elsewhere(tx, later, 3)).toBe(0);
      expect(await elsewhere(tx, w.addedPackage)).toBe(3);
    });
  });
});
