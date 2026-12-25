import { expect, test } from '@playwright/test';
import { rolledBack } from '../../../support/core/rls';
import {
  childRow,
  dayAt,
  familyMessage,
  leftOn,
  type LessonRow,
  lessonRow,
  lessonStatuses,
  marksOfPause,
  moment,
  pauseRow,
  pauseWindow,
  ruleRow,
  stateOf,
  teacherRow,
} from '../../../support/teaching/lesson-rows';

// course_pause_window(pause) by itself: which lessons a pause takes a child out of. The RPCs that
// call it are in finance/course-pause.sql.spec.ts.

test.describe('course_pause_window', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('it takes whole days in Riyadh, wherever the child lives, first and last included', async () => {
    await rolledBack(async (tx) => {
      for (const tz of ['Asia/Riyadh', 'America/New_York']) {
        const [teacher, child] = [await teacherRow(tx), await childRow(tx, { tz })];
        const on = async (day: number, time: string) =>
          lessonRow(tx, { teacher, at: await dayAt(tx, { day, time }), children: [child] });
        const before = await on(1, '23:59');
        const inside = [await on(2, '00:00'), await on(4, '23:59')];
        const after = await on(5, '00:00');
        const out = await pauseWindow(tx, await pauseRow(tx, { child, from: 2, until: 4 }));
        expect(out, tz).toEqual({ cancelled: inside.sort(), left: [] });
        expect(await stateOf(tx, before), tz).toMatchObject({ status: 'scheduled' });
        expect(await stateOf(tx, after), tz).toMatchObject({ status: 'scheduled' });
      }
    });
  });

  test('without a last day it takes every lesson still ahead and open', async () => {
    await rolledBack(async (tx) => {
      const [teacher, child] = [await teacherRow(tx), await childRow(tx)];
      const lesson = async (offset: string, status = 'scheduled') =>
        lessonRow(tx, { teacher, at: await moment(tx, offset), status, children: [child] });
      await lesson('0 seconds');
      const taken = [await lesson('1 second'), await lesson('300 days')];
      for (const status of (await lessonStatuses(tx)).filter((s) => s !== 'scheduled')) {
        const id = await lesson('2 days', status);
        if (status === 'confirmed') taken.push(id);
      }
      const out = await pauseWindow(tx, await pauseRow(tx, { child, from: 0, until: null }));
      expect(out).toEqual({ cancelled: taken.sort(), left: [] });
    });
  });

  test('a trial, a make-up, an instant lesson, one of a course and one of no rule: all', async () => {
    await rolledBack(async (tx) => {
      const [teacher, child] = [await teacherRow(tx), await childRow(tx)];
      const on = async (offset: string, over: Partial<LessonRow> = {}) =>
        lessonRow(tx, { teacher, at: await moment(tx, offset), children: [child], ...over });
      const missed = await on('-9 days', { status: 'excused' });
      const taken = [
        await on('2 days', { rule: await ruleRow(tx, { teacher, package: 'trial' }) }),
        await on('3 days', { makeupOf: { lesson: missed, child } }),
        await on('4 days', { instant: true }),
        await on('5 days', { rule: await ruleRow(tx, { teacher, package: '8' }) }),
        await on('6 days'),
      ];
      const out = await pauseWindow(tx, await pauseRow(tx, { child, from: 0, until: null }));
      expect(out).toEqual({ cancelled: taken.sort(), left: [] });
    });
  });

  test('alone: the academy cancels the lesson; with others: only the child leaves it', async () => {
    await rolledBack(async (tx) => {
      const teacher = await teacherRow(tx);
      const [child, friend] = [await childRow(tx), await childRow(tx)];
      const at = await moment(tx, '2 days');
      const alone = await lessonRow(tx, { teacher, at, children: [child] });
      const shared = await lessonRow(tx, { teacher, at, children: [child, friend] });
      const others = await lessonRow(tx, { teacher, at, children: [friend] });
      const pause = await pauseRow(tx, { child, from: 0, until: null });
      expect(await pauseWindow(tx, pause)).toEqual({ cancelled: [alone], left: [shared] });
      expect(await stateOf(tx, alone)).toEqual({
        status: 'cancelled_by_admin',
        reason: 'إيقاف مؤقت',
        children: [{ id: child, chargeable: false }],
      });
      const open = { status: 'scheduled', reason: null };
      const kept = { ...open, children: [{ id: friend, chargeable: true }] };
      expect(await stateOf(tx, shared)).toEqual(kept);
      expect(await stateOf(tx, others)).toEqual(kept);
    });
  });

  test('it notes how each lesson was marked, and a second run changes nothing', async () => {
    await rolledBack(async (tx) => {
      const teacher = await teacherRow(tx);
      const [child, friend] = [await childRow(tx), await childRow(tx)];
      const at = await moment(tx, '2 days');
      const free = await lessonRow(tx, { teacher, at, children: [child] });
      await tx`update public.lesson_students set chargeable = false where lesson_id = ${free}`;
      const alone = await lessonRow(tx, { teacher, at, children: [child] });
      const shared = await lessonRow(tx, { teacher, at, children: [child, friend] });
      const pause = await pauseRow(tx, { child, from: 0, until: null });
      await pauseWindow(tx, pause);
      const marks = await marksOfPause(tx, pause);
      expect(marks).toEqual({
        [free]: { kind: 'cancelled', before: false },
        [alone]: { kind: 'cancelled', before: true },
        [shared]: { kind: 'left', before: true },
      });
      expect(await pauseWindow(tx, pause)).toEqual({ cancelled: [], left: [] });
      expect(await marksOfPause(tx, pause)).toEqual(marks);
    });
  });

  test('messages still waiting to this family about these lessons are dropped, no others', async () => {
    await rolledBack(async (tx) => {
      const teacher = await teacherRow(tx);
      const [child, friend] = [await childRow(tx), await childRow(tx)];
      const at = await moment(tx, '2 days');
      const lesson = await lessonRow(tx, { teacher, at, children: [child, friend] });
      const later = await lessonRow(tx, {
        teacher,
        at: await moment(tx, '20 days'),
        children: [child],
      });
      await familyMessage(tx, { child, lesson, status: 'queued' });
      const kept = [
        await familyMessage(tx, { child, lesson, status: 'sent' }),
        await familyMessage(tx, { child, lesson: later, status: 'queued' }),
        await familyMessage(tx, { child: friend, lesson, status: 'queued' }),
      ];
      await pauseWindow(tx, await pauseRow(tx, { child, from: 0, until: 5 }));
      expect(await leftOn(tx, [lesson, later])).toEqual(kept.sort());
    });
  });
});
