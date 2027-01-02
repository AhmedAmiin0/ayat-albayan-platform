import { expect, test } from '@playwright/test';
import { rolledBack } from '../../../support/core/rls';
import type { Tx } from '../../../support/core/rls';
import {
  cancelLesson,
  cancelUnused,
  guestAlone,
  leave,
  leaveRest,
  onLessons,
  onRule,
  pauseCourse,
  place,
  refusalOf,
  resumeCourse,
  sharedWorld,
  stopCourse,
  tieOf,
  type PlaceAsk,
  type SharedWorld,
} from '../../../support/teaching/lesson-places';

// R-SCH-14, migration 20261230000120: the package of a student who has a place on another
// student's weekly lessons. The place ties it, whoever else is on the lesson.

const SHARED = 'course_unattributed';
const stopIt = (tx: Tx, w: SharedWorld) => refusalOf(tx, (sp) => stopCourse(sp, w, 'added'));
const cancelIt = (tx: Tx, w: SharedWorld) => refusalOf(tx, (sp) => cancelUnused(sp, w, 'added'));
const code = async (answer: Promise<{ code: string }>) => (await answer).code;
const refusedPlace = (tx: Tx, w: SharedWorld, ask: PlaceAsk) =>
  refusalOf(tx, (sp) => place(sp, w, ask));

test.describe('the added student has a place on the lessons of another', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a stop is refused for any place, a cancel for one that counts', async () => {
    for (const scope of ['one', 'remaining'] as const)
      for (const counted of [true, false])
        await rolledBack(async (tx) => {
          const w = await sharedWorld(tx);
          await place(tx, w, { scope, counted });
          expect(await code(stopIt(tx, w))).toBe(SHARED);
          expect(await code(cancelIt(tx, w))).toBe(counted ? SHARED : 'ok');
        });
  });

  test('alone on some lessons: refused, cancel that lesson, leave the rest, stop', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await guestAlone(tx, w);
      expect(await code(stopIt(tx, w))).toBe(SHARED);
      expect(await code(cancelIt(tx, w))).toBe(SHARED);
      const alone = await refusedPlace(tx, w, leaveRest());
      expect(alone.code).toBe('last_student');
      await cancelLesson(tx, w, w.lessons[0]);
      await place(tx, w, leaveRest({ lesson: w.lessons[1] }));
      expect((await stopCourse(tx, w, 'added')).cancelled_lessons).toEqual([]);
      expect(await onLessons(tx, w.lessons.slice(1))).toEqual([[w.first], [w.first]]);
      expect((await stopCourse(tx, w, 'first')).cancelled_lessons).toHaveLength(2);
    });
  });

  test('on single lessons only: taken off each, then the stop works', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w);
      await place(tx, w, { lesson: w.lessons[2] });
      await place(tx, w, leave());
      expect(await code(stopIt(tx, w))).toBe(SHARED);
      await place(tx, w, leave({ lesson: w.lessons[2] }));
      expect(await code(stopIt(tx, w))).toBe('ok');
    });
  });

  test('the first course is paused already: nobody joins it until it is resumed', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      const pause = await pauseCourse(tx, w, 'first');
      await tx`update public.lessons set status = 'scheduled' where id = ${w.lessons[2]}`;
      const ask = { lesson: w.lessons[2] };
      expect((await refusedPlace(tx, w, ask)).code).toBe('course_paused');
      await resumeCourse(tx, w, pause);
      expect((await refusedPlace(tx, w, ask)).code).toBe('ok');
    });
  });

  test('a place on a paused rule: resume, leave the rest from any lesson, stop', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      const pause = await pauseCourse(tx, w, 'first');
      await tx`insert into public.schedule_rule_students (rule_id, student_id)
        values (${w.rule}, ${w.added})`;
      const paused = await refusalOf(tx, (sp) => cancelUnused(sp, w, 'added'));
      expect(paused).toMatchObject({ code: SHARED, detail: { starts_at: null } });
      expect(await code(stopIt(tx, w))).toBe(SHARED);
      await resumeCourse(tx, w, pause);
      expect(await onLessons(tx, w.lessons)).toEqual([[w.first], [w.first], [w.first]]);
      // On the weekly rule, and not on the lesson that is open on the screen.
      expect(await place(tx, w, leaveRest())).toEqual({ lessons: [], replayed: false });
      expect(await onRule(tx, w.rule)).toEqual([w.first]);
      expect(await code(stopIt(tx, w))).toBe('ok');
    });
  });

  test('the added student is paused: resumed first, then taken off', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w, { scope: 'remaining' });
      const pause = await pauseCourse(tx, w, 'added');
      expect((await refusalOf(tx, (sp) => stopCourse(sp, w, 'first'))).code).toBe(SHARED);
      const paused = { student_id: w.added, starts_at: null };
      for (const sub of [w.firstPackage, w.addedPackage])
        expect(await tieOf(tx, { sub, flow: 'stop' })).toEqual(paused);
      expect((await refusedPlace(tx, w, leaveRest())).code).toBe('course_paused');
      await resumeCourse(tx, w, pause);
      const back = await tieOf(tx, { sub: w.addedPackage, flow: 'stop' });
      expect(back?.starts_at).not.toBeNull();
      await place(tx, w, leaveRest());
      expect((await refusalOf(tx, (sp) => stopCourse(sp, w, 'first'))).code).toBe('ok');
    });
  });
});
