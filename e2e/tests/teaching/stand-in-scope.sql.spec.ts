import { expect, test } from '@playwright/test';
import { rolledBack } from '../../support/core/rls';
import { BASE, HOUR } from '../../support/edit-time';
import { teacher } from '../../support/people/hr';
import { place, sharedWorld } from '../../support/teaching/lesson-places';
import { moveLesson } from '../../support/teaching/stand-in';
import { partOn, readsOf, scopeWorld } from '../../support/teaching/stand-in-scope';

// teacher_student_ids and teacher_thread_phones while the leave lessons part is on and off
// (migration stand_in_scope, docs/83-hr.md §5.10). Rolled back; database only.

const DAY = 24 * HOUR;

test.describe('who a stand-in may read', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('the student from the day it is set, never the phones of the family', async () => {
    await rolledBack(async (tx) => {
      await partOn(tx, true);
      const { regular, standIn, give, has, familyPhone } = await scopeWorld(tx);
      expect([await has(standIn), await familyPhone(standIn)]).toEqual([false, false]);
      await give(BASE);
      expect([await has(standIn), await familyPhone(standIn)]).toEqual([true, false]);
      expect([await has(regular), await familyPhone(regular)]).toEqual([true, true]);
    });
  });

  test('until three days after the lesson', async () => {
    await rolledBack(async (tx) => {
      await partOn(tx, true);
      const { standIn, give, has } = await scopeWorld(tx);
      await give(Date.now() - 3 * DAY - HOUR);
      expect(await has(standIn)).toBe(false);
      await give(Date.now() - 3 * DAY + HOUR);
      expect(await has(standIn)).toBe(true);
    });
  });

  test('a lesson moved away or cancelled gives nobody a student', async () => {
    await rolledBack(async (tx) => {
      await partOn(tx, true);
      const { regular, standIn, give, has } = await scopeWorld(tx);
      const moved = { lesson: await give(BASE), fromStatus: 'scheduled', at: BASE } as const;
      await moveLesson(tx, { ...moved, teacher: regular });
      expect(await has(standIn)).toBe(false);
      const own = await give(BASE + DAY, null);
      expect(await has(standIn)).toBe(true);
      await tx`update public.lessons set status = 'cancelled_by_admin' where id = ${own}`;
      expect(await has(standIn)).toBe(false);
    });
  });

  test('a stand-in lesson the family cancelled gives no student, before its hour or after', async () => {
    await rolledBack(async (tx) => {
      await partOn(tx, true);
      const { standIn, give, has } = await scopeWorld(tx);
      const cancel = (lesson: string) =>
        tx`update public.lessons set status = 'excused' where id = ${lesson}`;
      for (const at of [BASE, Date.now() - DAY]) {
        const lesson = await give(at);
        expect(await has(standIn)).toBe(true);
        await cancel(lesson);
        expect(await has(standIn)).toBe(false);
      }
      await cancel(await give(BASE + DAY, null));
      expect(await has(standIn)).toBe(true);
    });
  });

  test('a lesson of their own keeps the student and the phones, as before', async () => {
    await rolledBack(async (tx) => {
      await partOn(tx, true);
      const { standIn, give, has, familyPhone } = await scopeWorld(tx);
      await give(Date.now() - 30 * DAY, null);
      await give(BASE);
      expect([await has(standIn), await familyPhone(standIn)]).toEqual([true, true]);
    });
  });

  test('the part off: any lesson of the last ninety days, as before', async () => {
    await rolledBack(async (tx) => {
      await partOn(tx, false);
      const { standIn, give, has, familyPhone } = await scopeWorld(tx);
      await give(Date.now() - 91 * DAY);
      expect([await has(standIn), await familyPhone(standIn)]).toEqual([false, false]);
      const old = await give(Date.now() - 30 * DAY);
      await tx`update public.lessons set status = 'cancelled_by_admin' where id = ${old}`;
      expect([await has(standIn), await familyPhone(standIn)]).toEqual([true, true]);
      await tx`delete from public.settings where key = 'hr_leave_lessons_enabled'`;
      expect([await has(standIn), await familyPhone(standIn)]).toEqual([true, true]);
    });
  });

  test('a student added to a stand-in lesson gets the regular teacher, not the stand-in', async () => {
    await rolledBack(async (tx) => {
      await partOn(tx, true);
      const w = await sharedWorld(tx);
      const [lesson] = w.lessons;
      const standIn = await teacher(tx, { name: 'المعلمة البديلة' });
      await tx`update public.lessons set teacher_id = ${standIn}, stand_in_for = ${w.teacher}
        where id = ${lesson}`;
      const seen = () => readsOf(tx, { teacher: standIn, child: w.added });
      await place(tx, w);
      const [child] = await tx`select teacher_id from public.students where id = ${w.added}`;
      expect(child?.teacher_id).toBe(w.teacher);
      expect(await seen()).toEqual({ file: true, phone: false });
      await place(tx, w, { action: 'remove' });
      expect(await seen()).toEqual({ file: false, phone: false });
      await place(tx, w);
      await tx`update public.lessons set starts_at = now() - interval '3 days 2 hours',
        ends_at = now() - interval '3 days 1 hour' where id = ${lesson}`;
      expect(await seen()).toEqual({ file: false, phone: false });
    });
  });
});
