import { expect, test } from '@playwright/test';
import { rolledBack } from '../../../support/core/rls';
import {
  generated,
  leave,
  longAgo,
  moneyOf,
  onLessons,
  pauseCourse,
  place,
  resumeCourse,
  sharedWorld,
  statusesOf,
} from '../../../support/teaching/lesson-places';

// R-SCH-14: the added student is paused and comes back (migration 20261230000100).

test.describe('a pause of the added student', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  for (const scope of ['one', 'remaining'] as const)
    for (const counted of [true, false])
      test(`${scope}, counted ${String(counted)}: back on the lessons as before`, async () => {
        await rolledBack(async (tx) => {
          const w = await sharedWorld(tx);
          const { lessons } = await place(tx, w, { scope, counted });
          const before = await onLessons(tx, w.lessons);
          const pause = await pauseCourse(tx, w, 'added');
          expect(await onLessons(tx, w.lessons)).toEqual([[w.first], [w.first], [w.first]]);
          expect(await statusesOf(tx, w)).toEqual(['scheduled', 'scheduled', 'scheduled']);
          await resumeCourse(tx, w, pause);
          expect(await onLessons(tx, w.lessons)).toEqual(before);
          for (const id of lessons)
            expect(await moneyOf(tx, id, w.added)).toEqual({ counted, chargeable: counted });
        });
      });

  test('never on a lesson of the rule they had no place on before the pause', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w, { scope: 'remaining', lesson: w.lessons[1] });
      await place(tx, w, leave({ lesson: w.lessons[2] }));
      await longAgo(tx, w);
      const before = await onLessons(tx, w.lessons);
      await resumeCourse(tx, w, await pauseCourse(tx, w, 'added'));
      expect(await onLessons(tx, w.lessons)).toEqual(before);
    });
  });

  test('a lesson made during the pause takes the free place of the rule', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w, { scope: 'remaining', counted: false });
      const pause = await pauseCourse(tx, w, 'added');
      const later = (await generated(tx, w.rule, 28)) ?? '';
      expect(await onLessons(tx, [later])).toEqual([[w.first]]);
      await resumeCourse(tx, w, pause);
      expect(await moneyOf(tx, later, w.added)).toEqual({ counted: false, chargeable: false });
    });
  });
});
