import { expect, test } from '@playwright/test';
import { rolledBack } from '../../../support/core/rls';
import type { Tx } from '../../../support/core/rls';
import {
  bookOwn,
  leaveRest,
  longAgo,
  onRule,
  pauseCourse,
  place,
  refusalOf,
  refused,
  resumeCourse,
  sharedWorld,
  type SharedWorld,
  stopCourse,
  tiedTo,
} from '../../../support/teaching/lesson-places';

// R-SCH-14 on a weekly rule without a package: booked for both, or imported and joined later.

/** The first student's course, not linked to their package; `added` joins all of it. */
async function groupWorld(tx: Tx): Promise<SharedWorld> {
  const w = await sharedWorld(tx);
  await tx`update public.schedule_rules set subscription_id = null where id = ${w.rule}`;
  await longAgo(tx, w);
  await place(tx, w, { scope: 'remaining' });
  return w;
}
const stopIt = (tx: Tx, w: SharedWorld) => refusalOf(tx, (sp) => stopCourse(sp, w, 'added'));

test.describe('two students on a weekly rule without a package', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a change names the one who joined later, whoever asks', async () => {
    await rolledBack(async (tx) => {
      const w = await groupWorld(tx);
      for (const sub of [w.firstPackage, w.addedPackage])
        expect(await tiedTo(tx, { sub, flow: 'change' })).toBe(w.added);
    });
  });

  test('a change of an own course never sends the other one away', async () => {
    await rolledBack(async (tx) => {
      const w = await groupWorld(tx);
      await tx`update public.schedule_rule_students set created_at = now()
        where rule_id = ${w.rule}`;
      await bookOwn(tx, w, 'added');
      expect(await tiedTo(tx, { sub: w.addedPackage, flow: 'change' })).toBe(w.added);
      await place(tx, w, leaveRest());
      expect(await tiedTo(tx, { sub: w.addedPackage, flow: 'change' })).toBeNull();
      expect(await onRule(tx, w.rule)).toEqual([w.first]);
    });
  });

  test('one is paused: resumed first, then the other leaves and stops', async () => {
    await rolledBack(async (tx) => {
      const w = await groupWorld(tx);
      const pause = await pauseCourse(tx, w, 'first');
      expect((await stopIt(tx, w)).code).toBe('course_unattributed');
      expect(await refused(tx, w, leaveRest())).toBe('course_paused');
      await resumeCourse(tx, w, pause);
      await place(tx, w, leaveRest());
      expect((await stopIt(tx, w)).code).toBe('ok');
      expect(await onRule(tx, w.rule)).toEqual([w.first]);
    });
  });

  test('both are paused: the refusal says to resume, not to open a lesson', async () => {
    await rolledBack(async (tx) => {
      const w = await groupWorld(tx);
      await pauseCourse(tx, w, 'first');
      await pauseCourse(tx, w, 'added');
      expect((await stopIt(tx, w)).code).toBe('course_unattributed');
      const [row] = await tx<{ tie: object }[]>`select
        public.course_tie(${w.addedPackage}, 'stop') as tie`;
      expect(row?.tie).toEqual({ student_id: w.added, starts_at: null });
    });
  });
});
