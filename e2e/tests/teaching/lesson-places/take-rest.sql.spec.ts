import { expect, test } from '@playwright/test';
import { rolledBack } from '../../../support/core/rls';
import {
  cancelLesson,
  guestAlone,
  leave,
  leaveRest,
  onLessons,
  place,
  sharedWorld,
  statusesOf,
  takeRest,
} from '../../../support/teaching/lesson-places';

// R-SCH-14, refuse_shared_rule (migration 20261230000100): «this lesson and all after it» from a
// lesson moves or cancels only what its own students alone are on.

const SHARED = 'P0001 course_unattributed';
const TAKES = ['move', 'cancel'] as const;
const OPEN = ['scheduled', 'scheduled', 'scheduled'];

test.describe('moving or cancelling a lesson and all after it', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  for (const take of TAKES) {
    test(`${take}: refused while another student is on the rule or one lesson`, async () => {
      for (const scope of ['one', 'remaining'] as const)
        await rolledBack(async (tx) => {
          const w = await sharedWorld(tx);
          await place(tx, w, { scope, lesson: w.lessons[2] });
          expect(await takeRest(tx, w, { lessons: w.lessons, take })).toBe(SHARED);
          expect(await statusesOf(tx, w)).toEqual(OPEN);
          await place(tx, w, leaveRest({ lesson: w.lessons[2], scope }));
          expect(await takeRest(tx, w, { lessons: w.lessons, take })).toBe('ok');
        });
    });

    test(`${take}: refused while the added student is alone on one`, async () => {
      await rolledBack(async (tx) => {
        const w = await sharedWorld(tx);
        await guestAlone(tx, w);
        expect(await takeRest(tx, w, { lessons: w.lessons, take })).toBe(SHARED);
        await cancelLesson(tx, w, w.lessons[0]);
        const lessons = w.lessons.slice(1);
        await place(tx, w, leaveRest({ lesson: w.lessons[1] }));
        expect(await takeRest(tx, w, { lessons, take })).toBe('ok');
      });
    });

    test(`${take}: a rule without a package, one guest on a single lesson`, async () => {
      await rolledBack(async (tx) => {
        const w = await sharedWorld(tx);
        await tx`update public.schedule_rules set subscription_id = null where id = ${w.rule}`;
        await place(tx, w, { lesson: w.lessons[1] });
        expect(await takeRest(tx, w, { lessons: w.lessons, take })).toBe(SHARED);
        await place(tx, w, leave({ lesson: w.lessons[1] }));
        expect(await takeRest(tx, w, { lessons: w.lessons, take })).toBe('ok');
      });
    });
  }

  test('a group without a package: the move is refused while one misses a lesson', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await tx`update public.schedule_rules set subscription_id = null where id = ${w.rule}`;
      await place(tx, w, { scope: 'remaining' });
      await place(tx, w, leave({ lesson: w.lessons[1] }));
      const all = { lessons: w.lessons };
      expect(await takeRest(tx, w, { ...all, take: 'move' })).toBe(SHARED);
      await place(tx, w, { lesson: w.lessons[1] });
      const both = [w.first, w.added].sort();
      expect(await onLessons(tx, w.lessons)).toEqual([both, both, both]);
      expect(await takeRest(tx, w, { ...all, take: 'move' })).toBe('ok');
    });
  });

  test('a group without a package is cancelled together, also when one misses a lesson', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await tx`update public.schedule_rules set subscription_id = null where id = ${w.rule}`;
      await place(tx, w, { scope: 'remaining' });
      await place(tx, w, leave({ lesson: w.lessons[1] }));
      expect(await takeRest(tx, w, { lessons: w.lessons, take: 'cancel' })).toBe('ok');
    });
  });
});
