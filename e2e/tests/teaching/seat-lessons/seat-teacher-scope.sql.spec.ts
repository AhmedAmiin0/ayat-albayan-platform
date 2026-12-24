import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../../support/core/rls';
import { childOf, lessonOn, seatRule } from '../../../support/teaching/seat-lessons';
import { e2eTeacher } from '../../../support/teaching/teacher-clash';

// Migration 20261230000130: a group lesson does not make its teacher the child's private teacher.

const HOUR = 3_600_000;
const SOON = Math.floor(Date.now() / HOUR) * HOUR + 3 * HOUR;

async function anotherTeacher(tx: Tx): Promise<string> {
  const [t] = await tx<{ id: string }[]>`insert into public.teachers (display_name_ar, gender)
    values ('معلمة الدورة الخاصة', 'female') returning id`;
  if (!t) throw new Error('teacher not written');
  return t.id;
}

/** What each function says about this teacher and child. */
async function scope(tx: Tx, o: { teacher: string; child: string }) {
  const [row] = await tx<{ file: boolean; channel: boolean; list: boolean }[]>`select
    ${o.child} in (select public.teacher_student_ids(${o.teacher})) as file,
    ${o.teacher} in (select public.channel_teacher_ids(${o.child})) as channel,
    ${o.child} in (select public.teacher_channel_student_ids(${o.teacher})) as list`;
  return row;
}

test.describe('the teacher of a group and the private file', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a group lesson opens nothing; the assigned teacher keeps everything', async () => {
    await rolledBack(async (tx) => {
      const group = (await e2eTeacher(tx)).id;
      const own = await anotherTeacher(tx);
      const child = await childOf(tx, own);
      const { id: rule } = await seatRule(tx, { teacher: group });
      await lessonOn(tx, { rule, teacher: group, at: SOON, children: [child] });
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
      const substitute = (await e2eTeacher(tx)).id;
      const child = await childOf(tx, await anotherTeacher(tx));
      await lessonOn(tx, { rule: null, teacher: substitute, at: SOON, children: [child] });
      expect(await scope(tx, { teacher: substitute, child })).toEqual({
        file: true,
        channel: true,
        list: true,
      });
    });
  });
});
