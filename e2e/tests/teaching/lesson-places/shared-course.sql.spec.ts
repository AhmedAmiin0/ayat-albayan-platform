import { expect, test } from '@playwright/test';
import { rolledBack } from '../../../support/core/rls';
import type { Tx } from '../../../support/core/rls';
import {
  bookOwn,
  cancelUnused,
  leaveRest,
  onLessons,
  onRule,
  pauseCourse,
  place,
  refusalOf,
  sharedWorld,
  statusesOf,
  stopCourse,
  takeRest,
  tiedTo,
  type SharedWorld,
} from '../../../support/teaching/lesson-places';

// R-SCH-14, migration 20261230000120: the course whose package carries the weekly rule, while
// another student shares its lessons. Each refusal names the student to take off first.

const SHARED = 'course_unattributed';
const OPEN = ['scheduled', 'scheduled', 'scheduled'];
const FLOWS = {
  stop: (tx: Tx, w: SharedWorld) => stopCourse(tx, w, 'first'),
  cancel: (tx: Tx, w: SharedWorld) => cancelUnused(tx, w, 'first'),
  pause: (tx: Tx, w: SharedWorld) => pauseCourse(tx, w, 'first'),
};
const SHARING = [
  ['the weekly rule', { scope: 'remaining' }],
  ['one lesson of it', { scope: 'one' }],
  ['a free place on one lesson', { scope: 'one', counted: false }],
] as const;

test.describe('the first student shares the course', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  for (const [what, ask] of SHARING)
    test(`another student on ${what}: no stop, no cancel, no pause, no change`, async () => {
      await rolledBack(async (tx) => {
        const w = await sharedWorld(tx);
        await place(tx, w, ask);
        for (const run of [FLOWS.cancel, FLOWS.pause]) {
          const answer = await refusalOf(tx, (sp) => run(sp, w));
          expect(answer).toMatchObject({ code: SHARED, detail: { student_id: w.added } });
        }
        expect((await refusalOf(tx, (sp) => FLOWS.stop(sp, w))).code).toBe(SHARED);
        for (const flow of ['stop', 'change', 'pause', 'cancel'] as const)
          expect(await tiedTo(tx, { sub: w.firstPackage, flow }), flow).toBe(w.added);
        expect(await statusesOf(tx, w)).toEqual(OPEN);
        const [pauses] = await tx<{ n: number }[]>`select count(*)::int as n
          from public.course_pauses where student_id = ${w.first}`;
        expect(pauses?.n).toBe(0);
      });
    });

  for (const [name, run] of Object.entries(FLOWS))
    test(`the other student taken off: ${name} works, as before`, async () => {
      await rolledBack(async (tx) => {
        const w = await sharedWorld(tx);
        await place(tx, w, { scope: 'remaining' });
        await place(tx, w, leaveRest());
        expect((await refusalOf(tx, (sp) => run(sp, w))).code).toBe('ok');
        expect(await statusesOf(tx, w)).toEqual(OPEN.map(() => 'cancelled_by_admin'));
      });
    });

  test('the other one leaves, books an own course, and this one is stopped', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w, { scope: 'remaining' });
      await place(tx, w, leaveRest());
      const own = await bookOwn(tx, w, 'added');
      expect(await onRule(tx, own)).toEqual([w.added]);
      await stopCourse(tx, w, 'first');
      const [rule] = await tx`select status::text from public.schedule_rules where id = ${own}`;
      expect(rule).toEqual({ status: 'active' });
    });
  });

  test('a group booked together without a package pauses as before', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w, { scope: 'remaining' });
      await tx`update public.schedule_rules set subscription_id = null where id = ${w.rule}`;
      await pauseCourse(tx, w, 'first');
      expect(await statusesOf(tx, w)).toEqual(OPEN);
      expect(await onLessons(tx, w.lessons)).toEqual([[w.added], [w.added], [w.added]]);
    });
  });

  test('a rule whose lessons are all over ties nobody', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w, { scope: 'remaining' });
      await tx`update public.lessons set status = 'cancelled_by_admin' where rule_id = ${w.rule}`;
      expect(await tiedTo(tx, { sub: w.firstPackage, flow: 'stop' })).toBeNull();
      expect(await tiedTo(tx, { sub: w.addedPackage, flow: 'stop' })).toBeNull();
      expect(await takeRest(tx, w, { lessons: [], take: 'cancel' })).toBe('ok');
    });
  });
});
