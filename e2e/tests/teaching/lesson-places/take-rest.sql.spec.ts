import { expect, test } from '@playwright/test';
import { rolledBack } from '../../../support/core/rls';
import {
  cancelLesson,
  groupWorld,
  guestAlone,
  leave,
  leaveRest,
  onLessons,
  pauseCourse,
  place,
  refusalOf,
  resumeCourse,
  sameFamily,
  sendRest,
  sharedWorld,
  startOf,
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

  test('two families without a package: a cancel names the one who joined later', async () => {
    await rolledBack(async (tx) => {
      const w = await groupWorld(tx);
      const all = { lessons: w.lessons, take: 'cancel' as const };
      const refused = await refusalOf(tx, (sp) => sendRest(sp, w, all));
      expect(refused).toMatchObject({
        code: 'course_unattributed',
        detail: { student_id: w.added },
      });
      expect(Date.parse(refused.detail.starts_at ?? '')).toBe(await startOf(tx, w.lessons[0]));
      expect(await statusesOf(tx, w)).toEqual(OPEN);
      await place(tx, w, leaveRest());
      expect(await takeRest(tx, w, all)).toBe('ok');
      expect(await statusesOf(tx, w)).not.toContain('scheduled');
    });
  });

  test('two families on the lessons, one of them no longer on the rule: refused', async () => {
    await rolledBack(async (tx) => {
      const w = await groupWorld(tx);
      await tx`delete from public.schedule_rule_students
        where rule_id = ${w.rule} and student_id = ${w.added}`;
      expect(await takeRest(tx, w, { lessons: w.lessons, take: 'cancel' })).toBe(SHARED);
    });
  });

  test('the one to take off is paused: no lesson to open, resumed first', async () => {
    await rolledBack(async (tx) => {
      const w = await groupWorld(tx);
      const all = { lessons: w.lessons, take: 'cancel' as const };
      const pause = await pauseCourse(tx, w, 'added');
      const paused = { student_id: w.added, starts_at: null };
      expect((await refusalOf(tx, (sp) => sendRest(sp, w, all))).detail).toEqual(paused);
      await resumeCourse(tx, w, pause);
      await place(tx, w, leaveRest());
      expect(await takeRest(tx, w, all)).toBe('ok');
    });
  });

  test('brothers and sisters without a package are cancelled together', async () => {
    await rolledBack(async (tx) => {
      const w = await groupWorld(tx);
      await sameFamily(tx, w);
      await place(tx, w, leave({ lesson: w.lessons[1] }));
      expect(await takeRest(tx, w, { lessons: w.lessons, take: 'cancel' })).toBe('ok');
    });
  });
  test('a brother on one lesson only is cancelled along, one of another family is not', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await tx`update public.schedule_rules set subscription_id = null where id = ${w.rule}`;
      await place(tx, w, { lesson: w.lessons[1] });
      const all = { lessons: w.lessons, take: 'cancel' as const };
      expect(await takeRest(tx, w, all)).toBe(SHARED);
      await sameFamily(tx, w);
      expect(await takeRest(tx, w, all)).toBe('ok');
    });
  });
});
