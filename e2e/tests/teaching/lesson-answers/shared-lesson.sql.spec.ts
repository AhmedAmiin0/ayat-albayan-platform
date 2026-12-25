import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../../support/core/rls';
import {
  childRow,
  lessonRow,
  type LessonRow,
  moment,
  packageRow,
  pauseRow,
  pauseWindow,
  ruleRow,
  stateOf,
  teacherRow,
} from '../../../support/teaching/lesson-rows';

// One lesson with several children: each package, each file and each chat by itself.

/** What a child has used: the numbers of its lessons, and the count of its package. */
async function usedOf(tx: Tx, child: string) {
  const [row] = await tx<{ numbers: Record<string, number>; used: number }[]>`select
    (select coalesce(jsonb_object_agg(p.lesson_id, p.n), '{}') from public.v_package_lessons p
      where p.student_id = ${child}) as numbers,
    (select b.lessons_used::int from public.v_subscription_balance b
      where b.student_id = ${child}) as used`;
  return row;
}

/** Two children with a package each, a teacher both share, and a writer of held lessons. */
async function pair(tx: Tx) {
  const [teacher, own] = [await teacherRow(tx), await teacherRow(tx)];
  const [a, b] = [await childRow(tx, { teacher: own }), await childRow(tx, { teacher: own })];
  for (const child of [a, b]) await packageRow(tx, { child, startsIn: -30, total: 8 });
  const held = async (offset: string, lesson: Partial<LessonRow>) =>
    lessonRow(tx, { teacher, at: await moment(tx, offset), status: 'completed', ...lesson });
  return { teacher, a, b, held };
}

test.describe('one lesson with several children', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('it counts on the package of each child, at the number it has for that child', async () => {
    await rolledBack(async (tx) => {
      const { a, b, held } = await pair(tx);
      const [first, second] = [
        await held('-9 days', { children: [a] }),
        await held('-8 days', { children: [a] }),
      ];
      const shared = await held('-7 days', { children: [a, b] });
      const last = await held('-6 days', { children: [b] });
      expect(await usedOf(tx, a)).toEqual({
        numbers: { [first]: 1, [second]: 2, [shared]: 3 },
        used: 3,
      });
      expect(await usedOf(tx, b)).toEqual({ numbers: { [shared]: 1, [last]: 2 }, used: 2 });
    });
  });

  test('not chargeable for one child, it still counts for the other', async () => {
    await rolledBack(async (tx) => {
      const { a, b, held } = await pair(tx);
      const shared = await held('-7 days', { children: [a, b] });
      await tx`update public.lesson_students set chargeable = false
        where lesson_id = ${shared} and student_id = ${a}`;
      expect(await usedOf(tx, a)).toEqual({ numbers: {}, used: 0 });
      expect(await usedOf(tx, b)).toEqual({ numbers: { [shared]: 1 }, used: 1 });
    });
  });

  test('a trial and a make-up stay out for everybody on them', async () => {
    await rolledBack(async (tx) => {
      const { teacher, a, b, held } = await pair(tx);
      const missed = await held('-9 days', { children: [a], status: 'no_show' });
      const children = [a, b];
      await held('-7 days', { children, makeupOf: { lesson: missed, child: a } });
      await held('-6 days', { children, rule: await ruleRow(tx, { teacher, package: 'trial' }) });
      expect(await usedOf(tx, a)).toEqual({ numbers: { [missed]: 1 }, used: 1 });
      expect(await usedOf(tx, b)).toEqual({ numbers: {}, used: 0 });
    });
  });

  test('its teacher reaches the file and the chat of every child on it', async () => {
    await rolledBack(async (tx) => {
      const { teacher, a, b, held } = await pair(tx);
      await held('1 hour', { children: [a, b], status: 'scheduled' });
      const [row] = await tx<{ files: string[]; chats: string[] }[]>`select
        array(select public.teacher_student_ids(${teacher}))::text[] as files,
        array(select public.teacher_channel_student_ids(${teacher}))::text[] as chats`;
      expect(row?.files.sort()).toEqual([a, b].sort());
      expect(row?.chats.sort()).toEqual([a, b].sort());
    });
  });

  test('paused one after the other: the last child on it cancels the lesson', async () => {
    await rolledBack(async (tx) => {
      const { a, b, held } = await pair(tx);
      const shared = await held('2 days', { children: [a, b], status: 'confirmed' });
      const pause = async (child: string) =>
        pauseWindow(tx, await pauseRow(tx, { child, from: 0, until: null }));
      expect(await pause(a)).toEqual({ cancelled: [], left: [shared] });
      expect(await pause(b)).toEqual({ cancelled: [shared], left: [] });
      expect(await stateOf(tx, shared)).toMatchObject({
        status: 'cancelled_by_admin',
        children: [{ id: b, chargeable: false }],
      });
    });
  });
});
