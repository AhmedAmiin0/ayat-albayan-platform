import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../../support/core/rls';
import {
  childRow,
  dayAt,
  endedAtCutoff,
  lessonRow,
  lessonStatuses,
  moment,
  openPackageStatuses,
  packageRow,
  ruleRow,
  teacherRow,
  type LessonRow,
} from '../../../support/teaching/lesson-rows';

// v_package_lessons: the lessons that use up the packages of a child, numbered.

const usedOf = async (tx: Tx, child: string) =>
  (
    await tx<{ lesson: string; n: number }[]>`select lesson_id as lesson, n
      from public.v_package_lessons where student_id = ${child} order by n`
  ).map((r) => [r.lesson, r.n]);

/** A teacher, a child whose package began 30 days ago, and a writer of lessons they share. */
async function course(tx: Tx) {
  const [teacher, child] = [await teacherRow(tx), await childRow(tx)];
  await packageRow(tx, { child, startsIn: -30, total: 8 });
  const held = async (offset: string, lesson: Partial<LessonRow> = {}) =>
    lessonRow(tx, {
      teacher,
      at: await moment(tx, offset),
      status: 'completed',
      children: [child],
      ...lesson,
    });
  return { teacher, child, held };
}

test.describe('the lessons a package pays for', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('held, late, missed and excused lessons count, in the order they were held', async () => {
    await rolledBack(async (tx) => {
      const { child, held } = await course(tx);
      const counting = ['completed', 'late', 'no_show', 'excused'];
      const used = new Map<string, string>();
      for (const [i, status] of (await lessonStatuses(tx)).entries())
        used.set(status, await held(`-${String(20 - i)} days`, { status }));
      const lessons = await tx<{ id: string }[]>`select id from public.lessons
        where id = any(${counting.map((s) => used.get(s) ?? '')}::uuid[]) order by starts_at`;
      expect(await usedOf(tx, child)).toEqual(lessons.map((l, i) => [l.id, i + 1]));
      expect(lessons).toHaveLength(counting.length);
    });
  });

  test('ended without a report counts since the rule began, still running does not', async () => {
    await rolledBack(async (tx) => {
      const { child, held } = await course(tx);
      const open = async (at: string, status: string) => held('0 seconds', { at, status });
      await open(await endedAtCutoff(tx, '-1 second'), 'scheduled');
      const used = [
        await open(await endedAtCutoff(tx), 'scheduled'),
        await open(await moment(tx, '-45 minutes'), 'confirmed'),
      ];
      await open(await moment(tx, '-44 minutes -59 seconds'), 'scheduled');
      await open(await moment(tx, '1 day'), 'confirmed');
      expect(await usedOf(tx, child)).toEqual(used.map((id, i) => [id, i + 1]));
    });
  });

  test('not chargeable, trial, make-up and instant lessons stay out', async () => {
    await rolledBack(async (tx) => {
      const { teacher, child, held } = await course(tx);
      const missed = await held('-9 days', { status: 'no_show' });
      const free = await held('-8 days');
      await tx`update public.lesson_students set chargeable = false where lesson_id = ${free}`;
      await held('-7 days', { rule: await ruleRow(tx, { teacher, package: 'trial' }) });
      await held('-6 days', { makeupOf: { lesson: missed, child } });
      const instant = await held('-5 days');
      await tx`update public.lessons set instant = true where id = ${instant}`;
      const plain = await held('-4 days', { rule: await ruleRow(tx, { teacher }) });
      const paid = await held('-3 days', { rule: await ruleRow(tx, { teacher, package: '8' }) });
      const kept = [missed, plain, paid];
      expect(await usedOf(tx, child)).toEqual(kept.map((id, i) => [id, i + 1]));
    });
  });

  test('counting begins on the first day of the package, on the clock of the child', async () => {
    await rolledBack(async (tx) => {
      const teacher = await teacherRow(tx);
      const at = await dayAt(tx, { day: -10, time: '00:30' });
      const early = await dayAt(tx, { day: -11, time: '23:30' });
      const [near, far] = [await childRow(tx), await childRow(tx, { tz: 'America/New_York' })];
      for (const child of [near, far]) await packageRow(tx, { child, startsIn: -10, total: 8 });
      await lessonRow(tx, { teacher, at: early, status: 'completed', children: [near, far] });
      const lesson = await lessonRow(tx, {
        teacher,
        at,
        status: 'completed',
        children: [near, far],
      });
      expect(await usedOf(tx, near)).toEqual([[lesson, 1]]);
      expect(await usedOf(tx, far)).toEqual([]);
    });
  });

  test('a package opens the count on its first day in every status but cancelled', async () => {
    await rolledBack(async (tx) => {
      const teacher = await teacherRow(tx);
      for (const status of await openPackageStatuses(tx)) {
        const child = await childRow(tx);
        await packageRow(tx, { child, startsIn: -10, total: 8, status });
        const held = async (offset: string) =>
          lessonRow(tx, {
            teacher,
            at: await moment(tx, offset),
            status: 'completed',
            children: [child],
          });
        await held('-11 days');
        const onFirstDay = await held('-10 days');
        expect(await usedOf(tx, child), status).toEqual([[onFirstDay, 1]]);
      }
    });
  });

  test('a stopped package opens the count; one cancelled unused, or none, does not', async () => {
    await rolledBack(async (tx) => {
      const teacher = await teacherRow(tx);
      const at = await moment(tx, '-20 days');
      const childOf = async (cancelKind: 'unused' | 'stopped' | null) => {
        const child = await childRow(tx);
        await lessonRow(tx, { teacher, at, status: 'completed', children: [child] });
        if (cancelKind !== null)
          await packageRow(tx, { child, startsIn: -30, total: 8, status: 'cancelled', cancelKind });
        return child;
      };
      expect(await usedOf(tx, await childOf('stopped'))).toHaveLength(1);
      expect(await usedOf(tx, await childOf('unused'))).toEqual([]);
      expect(await usedOf(tx, await childOf(null))).toEqual([]);
    });
  });
});
