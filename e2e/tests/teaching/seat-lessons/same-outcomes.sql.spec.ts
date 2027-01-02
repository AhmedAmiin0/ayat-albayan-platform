import { expect, test } from '@playwright/test';
import type { Attendance } from '@ab/catalog';
import { rolledBack, type Tx } from '../../../support/core/rls';
import {
  childRow,
  lessonRow,
  moment,
  ruleRow,
  siblingRow,
  teacherRow,
} from '../../../support/teaching/lesson-rows';
import {
  keepOld,
  type ReportedLesson,
  reportedLesson,
  seatRule,
  submitReport,
  undone,
  withBoth,
} from '../../../support/teaching/seat-lessons';

// R-GRP-05. The reports of two siblings leave their private lesson as the text of before did, while
// a group of the same teacher has a lesson of its own: with a rule or without one, still open or
// closed already as the job for ended lessons leaves them («completed» or «no_show», no child
// marked). On a «confirmed» one only the row of the child is sent, so that both texts are asked
// about an open lesson. What else a submit writes and refuses: lesson-answers/submit-report. The
// other functions that write: same-effects.sql.spec.ts.

const ALL: Attendance[] = ['on_time', 'late', 'absent', 'excused'];
/** What the two reports say; null = the second one is not sent. */
const PAIRS = ALL.flatMap((first) => [null, ...ALL].map((second) => [first, second] as const));

interface Case {
  lesson: ReportedLesson;
  status: string;
  says: (typeof PAIRS)[number];
}

/** An open lesson of a group, with a child nobody has reported yet. */
async function groupBeside(tx: Tx, teacher: string) {
  const { id: rule } = await seatRule(tx, { teacher });
  const at = await moment(tx, '-1 hour');
  return lessonRow(tx, { teacher, rule, at, children: [await childRow(tx)] });
}

async function leaves(tx: Tx, fn: string, { lesson, status, says }: Case) {
  await tx`update public.lessons set status = ${status}::text::public.lesson_status
    where id = ${lesson.id}`;
  for (const [of, attendance] of says.entries())
    if (attendance) await submitReport(tx, { lesson, of, attendance }, fn);
  const [row] = await tx<{ status: string }[]>`select l.status::text,
      (select jsonb_agg(jsonb_build_array(ls.attendance, ls.chargeable) order by ls.student_id)
       from public.lesson_students ls where ls.lesson_id = l.id) as children,
      (select jsonb_agg(jsonb_build_array(a.before, a.after) order by a.after::text)
       from public.audit_log a where a.entity = 'lessons' and a.entity_id = l.id) as audited
    from public.lessons l where l.id = ${lesson.id}`;
  return row;
}

test.describe('the reports settle a private lesson as before', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  for (const kind of ['of a rule', 'without a rule'])
    test(`a lesson ${kind}`, async () => {
      await rolledBack(async (tx) => {
        const teacher = await teacherRow(tx);
        const rule = kind === 'of a rule' ? await ruleRow(tx, { teacher, package: '8' }) : null;
        const first = await childRow(tx);
        const children = [first, await siblingRow(tx, first)];
        const lesson = await reportedLesson(tx, { teacher, rule, children });
        await groupBeside(tx, teacher);
        await keepOld(tx, 'submit_report');
        const cases = ['scheduled', 'confirmed', 'completed', 'no_show'].flatMap((status) =>
          PAIRS.map((says) => ({ lesson, status, says })),
        );
        const { old, now } = await withBoth(tx, 'submit_report', async (sp, fn) => {
          const seen = [];
          for (const one of cases) seen.push(await undone(sp, (t) => leaves(t, fn, one)));
          return seen;
        });
        const statuses = new Set(now.map((row) => row?.status));
        expect(statuses).toEqual(new Set(['confirmed', 'completed', 'late', 'no_show', 'excused']));
        expect(now).toEqual(old);
      });
    });
});
