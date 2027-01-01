import { expect, test } from '@playwright/test';
import { rolledBack } from '../../../support/core/rls';
import type { Tx } from '../../../support/core/rls';
import { stop } from '../../../support/teaching/course-stop';
import { pauseRow, pauseWindow } from '../../../support/teaching/lesson-rows';
import {
  onLessons,
  place,
  refused,
  sharedWorld,
  type SharedWorld,
} from '../../../support/teaching/lesson-places';
import { outcome } from '../../../support/teaching/teacher-clash';

// R-SCH-14, migration 20261230000120: the course of one student never takes the lessons of another
// family that shares them.

const SHARED = 'P0001 course_unattributed';
const first = (w: SharedWorld) => ({ student: w.first, sub: w.firstPackage, actor: w.actor });
const added = (w: SharedWorld) => ({ student: w.added, sub: w.addedPackage, actor: w.actor });
const cancelUnused = (tx: Tx, w: SharedWorld) =>
  outcome(
    tx,
    (sp) =>
      sp`select public.cancel_unused_package(${sp.json({
        subscription_id: w.firstPackage,
        student_id: w.first,
        actor: w.actor,
        reason: 'خطأ',
      })})`,
  );
const statuses = async (tx: Tx, w: SharedWorld) => {
  const rows = await tx<{ status: string }[]>`select status::text from public.lessons
    where id in ${tx([...w.lessons])} order by starts_at`;
  return rows.map((r) => r.status);
};
const OPEN = ['scheduled', 'scheduled', 'scheduled'];

test.describe('a course whose lessons another family shares', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('stopping either course is refused while they share the weekly rule', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w, { scope: 'remaining' });
      expect(await outcome(tx, (sp) => stop(sp, first(w)))).toBe(SHARED);
      expect(await outcome(tx, (sp) => stop(sp, added(w)))).toBe(SHARED);
      expect(await cancelUnused(tx, w)).toBe(SHARED);
      expect(await statuses(tx, w)).toEqual(OPEN);
    });
  });

  test('one shared lesson is enough for it', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w);
      expect(await outcome(tx, (sp) => stop(sp, first(w)))).toBe(SHARED);
      expect(await outcome(tx, (sp) => stop(sp, added(w)))).toBe(SHARED);
      expect(await cancelUnused(tx, w)).toBe(SHARED);
      expect(await statuses(tx, w)).toEqual(OPEN);
    });
  });

  test('the first student taken off: the stop takes only what was theirs alone', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      const lesson = w.lessons[1];
      await place(tx, w, { scope: 'remaining', lesson });
      await place(tx, w, { action: 'remove', scope: 'remaining', lesson, student: w.first });
      const done = await stop(tx, first(w));
      expect(done.cancelled_lessons).toEqual([w.lessons[0]]);
      expect(await statuses(tx, w)).toEqual(['cancelled_by_admin', 'scheduled', 'scheduled']);
      expect(await onLessons(tx, w.lessons.slice(1))).toEqual([[w.added], [w.added]]);
    });
  });

  test('the added student taken off: both courses stop as before', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w, { scope: 'remaining' });
      await place(tx, w, { action: 'remove', scope: 'remaining' });
      expect((await stop(tx, added(w))).cancelled_lessons).toEqual([]);
      expect((await stop(tx, first(w))).cancelled_lessons.sort()).toEqual([...w.lessons].sort());
    });
  });

  test('a pause of one leaves the other on every lesson', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w, { scope: 'remaining' });
      const pause = await pauseRow(tx, { child: w.first, from: 0, until: null });
      expect((await pauseWindow(tx, pause)).left.sort()).toEqual([...w.lessons].sort());
      expect(await statuses(tx, w)).toEqual(OPEN);
      expect(await onLessons(tx, w.lessons)).toEqual([[w.added], [w.added], [w.added]]);
      const last = { action: 'remove', student: w.added } as const;
      expect(await refused(tx, w, last)).toBe('last_student');
    });
  });
});
