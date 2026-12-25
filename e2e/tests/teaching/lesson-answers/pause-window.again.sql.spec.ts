import { expect, test } from '@playwright/test';
import { rolledBack } from '../../../support/core/rls';
import {
  childRow,
  familyMessage,
  leftOn,
  lessonRow,
  marksOfPause,
  moment,
  pauseRow,
  pauseWindow,
  siblingRow,
  stateOf,
  teacherRow,
} from '../../../support/teaching/lesson-rows';

// course_pause_window(pause) where one lesson meets it twice: run again after the lessons were
// opened by hand, and two children of one family on the same lesson.

test.describe('course_pause_window, run again and with siblings', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a lesson opened again is taken again, and the note says how it was the last time', async () => {
    await rolledBack(async (tx) => {
      const [child, friend] = [await childRow(tx), await childRow(tx)];
      const [teacher, at] = [await teacherRow(tx), await moment(tx, '2 days')];
      const alone = await lessonRow(tx, { teacher, at, children: [child] });
      await tx`update public.lesson_students set chargeable = false where lesson_id = ${alone}`;
      const shared = await lessonRow(tx, { teacher, at, children: [child, friend] });
      const pause = await pauseRow(tx, { child, from: 0, until: null });
      expect(await pauseWindow(tx, pause)).toEqual({ cancelled: [alone], left: [shared] });
      expect(await marksOfPause(tx, pause)).toEqual({
        [alone]: { kind: 'cancelled', before: false },
        [shared]: { kind: 'left', before: true },
      });

      await tx`update public.lessons set status = 'scheduled', cancel_reason = null
        where id = ${alone}`;
      await tx`update public.lesson_students set chargeable = true where lesson_id = ${alone}`;
      await tx`update public.lesson_students set lesson_id = ${alone} where lesson_id = ${shared}`;
      await tx`insert into public.lesson_students (lesson_id, student_id, chargeable)
        values (${shared}, ${child}, false)`;
      expect(await pauseWindow(tx, pause)).toEqual({ cancelled: [shared], left: [alone] });
      expect(await marksOfPause(tx, pause)).toEqual({
        [alone]: { kind: 'left', before: true },
        [shared]: { kind: 'cancelled', before: false },
      });
      expect(await stateOf(tx, alone)).toMatchObject({
        status: 'scheduled',
        children: [{ id: friend, chargeable: true }],
      });
      expect(await stateOf(tx, shared)).toMatchObject({
        status: 'cancelled_by_admin',
        children: [{ id: child, chargeable: false }],
      });
    });
  });

  // Today's behaviour, written down and not wished for: messages are dropped by family, so the
  // sibling who stays on the lesson loses the reminder that was waiting too.
  test('a sibling stays on the lesson, but the waiting reminder of the family goes', async () => {
    await rolledBack(async (tx) => {
      const [teacher, child] = [await teacherRow(tx), await childRow(tx)];
      const sibling = await siblingRow(tx, child);
      const at = await moment(tx, '2 days');
      const shared = await lessonRow(tx, { teacher, at, children: [child, sibling] });
      const theirs = await lessonRow(tx, { teacher, at, children: [sibling] });
      await familyMessage(tx, { child: sibling, lesson: shared, status: 'queued' });
      const kept = await familyMessage(tx, { child: sibling, lesson: theirs, status: 'queued' });
      const pause = await pauseRow(tx, { child, from: 0, until: null });
      expect(await pauseWindow(tx, pause)).toEqual({ cancelled: [], left: [shared] });
      expect(await stateOf(tx, shared)).toMatchObject({
        status: 'scheduled',
        children: [{ id: sibling, chargeable: true }],
      });
      expect(await leftOn(tx, [shared, theirs])).toEqual([kept]);
    });
  });
});
