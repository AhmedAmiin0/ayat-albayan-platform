import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../../support/core/rls';
import {
  childRow,
  lessonRow,
  lessonStatuses,
  moment,
  ruleRow,
  teacherRow,
} from '../../../support/teaching/lesson-rows';

// v_lesson_sequence: the number a lesson has for each child on it.

const numbersOf = async (tx: Tx, child: string) =>
  (
    await tx<{ lesson: string }[]>`select lesson_id as lesson from public.v_lesson_sequence
      where student_id = ${child} order by seq`
  ).map((r) => r.lesson);

test.describe('the number of a lesson', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('only held lessons have one', async () => {
    await rolledBack(async (tx) => {
      const [teacher, child] = [await teacherRow(tx), await childRow(tx)];
      const held: string[] = [];
      for (const status of await lessonStatuses(tx)) {
        const at = await moment(tx, '-3 days');
        const lesson = await lessonRow(tx, { teacher, at, status, children: [child] });
        if (status === 'completed') held.push(lesson);
      }
      expect(await numbersOf(tx, child)).toEqual(held);
    });
  });

  test('each child counts its own, in the order they were held', async () => {
    await rolledBack(async (tx) => {
      const [teacher, first, second] = [
        await teacherRow(tx),
        await childRow(tx),
        await childRow(tx),
      ];
      const held = async (offset: string, children: string[]) =>
        lessonRow(tx, { teacher, at: await moment(tx, offset), status: 'completed', children });
      const shared = await held('-2 days', [first, second]);
      const old = await held('-9 days', [first]);
      const fresh = await held('-1 day', [second]);
      expect(await numbersOf(tx, first)).toEqual([old, shared]);
      expect(await numbersOf(tx, second)).toEqual([shared, fresh]);
      const seqs = await tx<{ seq: number }[]>`select seq::int as seq from public.v_lesson_sequence
        where lesson_id = ${shared} order by seq`;
      expect(seqs.map((r) => r.seq)).toEqual([1, 2]);
    });
  });

  test('two lessons of the same second keep one fixed order', async () => {
    await rolledBack(async (tx) => {
      const [child, at] = [await childRow(tx), await moment(tx, '-3 days')];
      const held: string[] = [];
      for (const teacher of [await teacherRow(tx), await teacherRow(tx), await teacherRow(tx)])
        held.push(await lessonRow(tx, { teacher, at, status: 'completed', children: [child] }));
      expect(await numbersOf(tx, child)).toEqual(held.sort());
    });
  });

  test('a trial, a make-up, an instant lesson and one of a course all count', async () => {
    await rolledBack(async (tx) => {
      const [teacher, child] = [await teacherRow(tx), await childRow(tx)];
      const at = await moment(tx, '-9 days');
      const missed = await lessonRow(tx, { teacher, at, status: 'excused', children: [child] });
      const kinds = [
        { rule: await ruleRow(tx, { teacher, package: 'trial' }) },
        { makeupOf: { lesson: missed, child } },
        { instant: true },
        { rule: await ruleRow(tx, { teacher }) },
      ];
      const held: string[] = [];
      for (const [i, kind] of kinds.entries())
        held.push(
          await lessonRow(tx, {
            teacher,
            at: await moment(tx, `-${String(8 - i)} days`),
            status: 'completed',
            children: [child],
            ...kind,
          }),
        );
      expect(await numbersOf(tx, child)).toEqual(held);
    });
  });
});
