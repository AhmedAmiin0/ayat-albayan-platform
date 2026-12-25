import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../../support/core/rls';
import { childRow, lessonRow, moment, teacherRow } from '../../../support/teaching/lesson-rows';
import { seatRule } from '../../../support/teaching/seat-lessons';

// R-GRP-08, migration 20261229000820: a group lesson does not make its teacher the child's private
// teacher.

/** What each function says about this teacher and child. */
async function scope(tx: Tx, o: { teacher: string; child: string }) {
  const [row] = await tx<{ file: boolean; channel: boolean; list: boolean }[]>`select
    ${o.child}::uuid in (select public.teacher_student_ids(${o.teacher})) as file,
    ${o.teacher}::uuid in (select public.channel_teacher_ids(${o.child})) as channel,
    ${o.child}::uuid in (select public.teacher_channel_student_ids(${o.teacher})) as list`;
  return row;
}

test.describe('the teacher of a group and the private file', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a group lesson opens nothing; the assigned teacher keeps everything', async () => {
    await rolledBack(async (tx) => {
      const [group, own] = [await teacherRow(tx), await teacherRow(tx)];
      const child = await childRow(tx, { teacher: own });
      const { id: rule } = await seatRule(tx, { teacher: group });
      const at = await moment(tx, '3 hours');
      await lessonRow(tx, { rule, teacher: group, at, children: [child] });
      expect(await scope(tx, { teacher: group, child })).toEqual({
        file: false,
        channel: false,
        list: false,
      });
      expect(await scope(tx, { teacher: own, child })).toEqual({
        file: true,
        channel: true,
        list: true,
      });
    });
  });

  test('a substitute on a private lesson keeps the access a lesson gives', async () => {
    await rolledBack(async (tx) => {
      const substitute = await teacherRow(tx);
      const child = await childRow(tx, { teacher: await teacherRow(tx) });
      const at = await moment(tx, '3 hours');
      await lessonRow(tx, { teacher: substitute, at, children: [child] });
      expect(await scope(tx, { teacher: substitute, child })).toEqual({
        file: true,
        channel: true,
        list: true,
      });
    });
  });
});
