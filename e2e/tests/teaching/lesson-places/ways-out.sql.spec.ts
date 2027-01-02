import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { change, changeOf, seedCourse } from '../../../support/finance/change-course';
import { rolledBack } from '../../../support/core/rls';
import type { Tx } from '../../../support/core/rls';
import { childRow, packageRow } from '../../../support/teaching/lesson-rows';
import {
  bookOwn,
  leave,
  leaveRest,
  onLessons,
  onRule,
  place,
  refusalOf,
  refused,
  sharedWorld,
  stopCourse,
  type SharedWorld,
} from '../../../support/teaching/lesson-places';

// R-SCH-14: from a shared course to two separate ones, each step the one the refusal names.

type Seeded = Awaited<ReturnType<typeof seedCourse>>;

/** A course booked through create_booking, and a student of another family with a package. */
async function bookedWorld(tx: Tx): Promise<{ w: SharedWorld; c: Seeded }> {
  const c = await seedCourse(tx);
  const added = await childRow(tx);
  const [rule = ''] = c.rules;
  const [a = '', b = ''] = c.lessons.filter((l) => l.rule_id === rule).map((l) => l.id);
  const addedPackage = await packageRow(tx, { child: added, startsIn: -30, total: 8 });
  const students = { first: c.students[0] ?? '', added, firstPackage: c.sub, addedPackage };
  const w = { ...students, actor: c.actor, teacher: c.teacher, rule };
  return { c, w: { ...w, lessons: [a, b, b] } };
}

test.describe('a shared course becomes two', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('the added one leaves, the first gets new days, the added one an own course', async () => {
    await rolledBack(async (tx) => {
      const { w, c } = await bookedWorld(tx);
      await place(tx, w, { scope: 'remaining' });
      const payload = changeOf(c, { requestId: randomUUID() });
      const first = leaveRest({ student: w.first });
      expect(await refused(tx, w, first)).toBe('course_owner');
      const shared = await refusalOf(tx, (sp) => change(sp, payload));
      expect(shared).toMatchObject({
        code: 'course_unattributed',
        detail: { student_id: w.added },
      });
      await place(tx, w, leaveRest());
      const moved = await change(tx, payload);
      expect(moved.rule_ids).not.toContain(w.rule);
      for (const rule of moved.rule_ids) expect(await onRule(tx, rule)).toEqual([w.first]);
      expect(await onRule(tx, await bookOwn(tx, w, 'added'))).toEqual([w.added]);
    });
  });

  test('new days for the first student never move a lesson another one is on', async () => {
    await rolledBack(async (tx) => {
      const { w, c } = await bookedWorld(tx);
      const payload = changeOf(c, { requestId: randomUUID() });
      await place(tx, w, { lesson: w.lessons[1] });
      expect((await refusalOf(tx, (sp) => change(sp, payload))).code).toBe('course_unattributed');
      await place(tx, w, leave({ lesson: w.lessons[1] }));
      expect((await refusalOf(tx, (sp) => change(sp, payload))).code).toBe('ok');
    });
  });
});

// Put in by hand before this change: both on the rule, the later lessons hold only the first one.
test.describe('a weekly rule with two students whose lessons hold one', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  async function halfWorld(tx: Tx): Promise<SharedWorld> {
    const w = await sharedWorld(tx);
    await place(tx, w, { scope: 'remaining' });
    await tx`delete from public.lesson_students where student_id = ${w.added}
      and lesson_id in ${tx(w.lessons.slice(1))}`;
    return w;
  }

  test('the second joins the rest from the first lesson where they are missing', async () => {
    await rolledBack(async (tx) => {
      const w = await halfWorld(tx);
      const both = [w.first, w.added].sort();
      const ask = { lesson: w.lessons[1], scope: 'remaining' } as const;
      expect((await place(tx, w, ask)).lessons).toEqual(w.lessons.slice(1));
      expect(await onLessons(tx, w.lessons)).toEqual([both, both, both]);
    });
  });

  test('or leaves it, from a lesson that does not hold them, and both courses stop', async () => {
    await rolledBack(async (tx) => {
      const w = await halfWorld(tx);
      for (const who of ['first', 'added'] as const)
        expect((await refusalOf(tx, (sp) => stopCourse(sp, w, who))).code).toBe(
          'course_unattributed',
        );
      await place(tx, w, leaveRest({ lesson: w.lessons[1] }));
      expect(await onRule(tx, w.rule)).toEqual([w.first]);
      await place(tx, w, leave());
      for (const who of ['first', 'added'] as const)
        expect((await refusalOf(tx, (sp) => stopCourse(sp, w, who))).code).toBe('ok');
    });
  });
});
