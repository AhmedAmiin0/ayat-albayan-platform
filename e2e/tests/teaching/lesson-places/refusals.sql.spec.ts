import { expect, test } from '@playwright/test';
import { rolledBack } from '../../../support/core/rls';
import { childRow, lessonRow, moment, pauseRow } from '../../../support/teaching/lesson-rows';
import { place, refused, reportRow, sharedWorld } from '../../../support/teaching/lesson-places';
import { seatRule } from '../../../support/teaching/seat-lessons';

// What change_lesson_students refuses; a refusal writes nothing (migration 20261230000110).

test.describe('a place on a lesson is refused', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  for (const [name, set, code] of [
    ['it has begun', "starts_at = now() - interval '1 minute'", 'lesson_past'],
    ['it was held', "status = 'completed'", 'lesson_not_open'],
    ['it was cancelled', "status = 'cancelled_by_admin'", 'lesson_not_open'],
    ['it is an instant one', 'instant = true', 'instant_lesson'],
  ] as const)
    test(`${name}: ${code}`, async () => {
      await rolledBack(async (tx) => {
        const w = await sharedWorld(tx);
        await tx`update public.lessons set ${tx.unsafe(set)} where id = ${w.lessons[0]}`;
        expect(await refused(tx, w)).toBe(code);
      });
    });

  test('a trial, a make-up and a lesson of a group course', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      const [at, own] = [await moment(tx, '9 days'), { teacher: w.teacher, children: [w.first] }];
      const missed = await lessonRow(tx, {
        ...own,
        at: await moment(tx, '-3 days'),
        status: 'no_show',
      });
      const makeup = await lessonRow(tx, {
        ...own,
        at,
        makeupOf: { lesson: missed, child: w.first },
      });
      expect(await refused(tx, w, { lesson: makeup })).toBe('makeup_one_student');
      const { id: rule } = await seatRule(tx, { teacher: w.teacher });
      const seat = await lessonRow(tx, { ...own, rule, at: await moment(tx, '10 days') });
      expect(await refused(tx, w, { lesson: seat })).toBe('series_rule');
      await tx`update public.schedule_rules set package = 'trial', subscription_id = null
        where id = ${w.rule}`;
      expect(await refused(tx, w)).toBe('trial_lesson');
    });
  });

  test('a report, or an attendance, on one of the lessons it touches', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      const last = w.lessons[2];
      await tx`update public.lesson_students set attendance = 'excused' where lesson_id = ${last}`;
      expect(await refused(tx, w, { scope: 'remaining' })).toBe('lesson_has_outcome');
      await tx`update public.lesson_students set attendance = null where lesson_id = ${last}`;
      await reportRow(tx, w, { lesson: last, student: w.first, status: 'submitted' });
      expect(await refused(tx, w, { scope: 'remaining' })).toBe('lesson_has_report');
      expect(await refused(tx, w, { scope: 'one' })).toBe('ok');
    });
  });

  test("a clash in the student's own week, on any of the lessons", async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      const at = await moment(tx, '14 days 30 minutes');
      const busy = await lessonRow(tx, { teacher: w.teacher, at, children: [w.added] });
      expect(await refused(tx, w, { scope: 'remaining' })).toBe('student_clash');
      await tx`update public.lessons set status = 'cancelled_by_admin' where id = ${busy}`;
      expect(await refused(tx, w, { scope: 'remaining' })).toBe('ok');
    });
  });

  test('a paused course, of the student or of the one the rule is for', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      const pause = await pauseRow(tx, { child: w.added, from: 30, until: null });
      expect(await refused(tx, w)).toBe('course_paused');
      await tx`delete from public.course_pauses where id = ${pause}`;
      const his = await pauseRow(tx, { child: w.first, from: 30, until: null });
      await tx`update public.course_pauses set rule_ids = array[${w.rule}]::uuid[] where id = ${his}`;
      expect(await refused(tx, w, { scope: 'remaining' })).toBe('course_paused');
      // A planned pause does not list a rule made after it.
      await tx`update public.course_pauses set rule_ids = '{}' where id = ${his}`;
      expect(await refused(tx, w, { scope: 'remaining' })).toBe('course_paused');
    });
  });

  test('an eleventh student, also when only a later lesson is full', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      for (let i = 0; i < 9; i += 1)
        await tx`insert into public.lesson_students (lesson_id, student_id)
          values (${w.lessons[1]}, ${await childRow(tx)})`;
      expect(await refused(tx, w, { lesson: w.lessons[1] })).toBe('lesson_full');
      expect(await refused(tx, w, { scope: 'remaining' })).toBe('lesson_full');
      expect(await refused(tx, w)).toBe('ok');
    });
  });

  test('a student who is on it, a rule that ended, a lesson without a rule', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w);
      expect(await refused(tx, w)).toBe('already_on_lesson');
      await tx`update public.schedule_rules set status = 'ended' where id = ${w.rule}`;
      const lesson = w.lessons[1];
      expect(await refused(tx, w, { lesson, scope: 'remaining' })).toBe('rule_not_active');
      const own = { teacher: w.teacher, children: [w.first] };
      const single = await lessonRow(tx, { ...own, at: await moment(tx, '9 days') });
      expect(await refused(tx, w, { lesson: single, scope: 'remaining' })).toBe('no_rule');
      expect(await refused(tx, w, { lesson: single })).toBe('ok');
    });
  });

  test('a lesson that is not what the screen showed', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      for (const seen of [
        { starts_at: await moment(tx, '8 days') },
        { ends_at: await moment(tx, '8 days') },
        { teacher_id: w.first },
        { rule_id: null },
        { student_ids: [w.first, w.teacher] },
        { student_ids: [w.teacher] },
        { lessons: 2 },
      ])
        expect(await refused(tx, w, { seen }), Object.keys(seen)[0]).toBe('lesson_changed');
      expect(await refused(tx, w)).toBe('ok');
    });
  });
});
