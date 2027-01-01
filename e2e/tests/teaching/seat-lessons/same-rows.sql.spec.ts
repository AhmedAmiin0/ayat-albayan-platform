import { expect, test } from '@playwright/test';
import { rolledBack } from '../../../support/core/rls';
import {
  type ChangedName,
  IN_A_GROUP,
  keepOld,
  plainWorld,
} from '../../../support/teaching/seat-lessons';

// R-GRP-05. Of a child who is in no group, what is read answers as the text it replaced, over every
// teacher, child and lesson of the database. The functions that write: same-effects.sql.spec.ts.

const lessonsOf = (from: string) =>
  `select lesson_id, student_id as child, starts_at, seq from ${from}`;
const perTeacher = (from: string) =>
  `select t.id as teacher, x.child from public.teachers t cross join lateral ${from}(t.id) x(child)`;
const perChild = (from: string) =>
  `select s.id as child, x.teacher from public.students s cross join lateral ${from}(s.id) x(teacher)`;

const READERS: [ChangedName, (from: string) => string][] = [
  ['v_lesson_sequence', lessonsOf],
  ['teacher_student_ids', perTeacher],
  ['channel_teacher_ids', perChild],
  ['teacher_channel_student_ids', perTeacher],
];

/** The api specs before this one may have left a group in the database. */
const outsideGroups = (rows: string): string =>
  `select * from (${rows}) x where child not in (${IN_A_GROUP})`;

const countOf = (rows: string): string => `(select count(*)::int from (${rows}) c)`;

test.describe('without a group the changed readers answer as before', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  for (const [name, rowsOf] of READERS) {
    test(`${name} gives the same rows`, async () => {
      await rolledBack(async (tx) => {
        await plainWorld(tx);
        await keepOld(tx, name);
        const from = (view: string) => outsideGroups(rowsOf(`public.${view}`));
        const [old, now] = [from(`old_${name}`), from(name)];
        const [row] = await tx.unsafe(`select ${countOf(`${old} except all ${now}`)} as gone,
          ${countOf(`${now} except all ${old}`)} as added, ${countOf(now)} > 0 as some`);
        expect(row).toEqual({ gone: 0, added: 0, some: true });
      });
    });
  }
});
