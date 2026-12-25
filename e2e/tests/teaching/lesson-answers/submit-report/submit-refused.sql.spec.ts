import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../../../support/core/rls';
import { childRow, teacherRow } from '../../../../support/teaching/lesson-rows';
import {
  callSubmit,
  keepOld,
  type ReportedLesson,
  reportedLesson,
  submitReport,
  withBoth,
} from '../../../../support/teaching/seat-lessons';
import { outcome } from '../../../../support/teaching/teacher-clash';

// submit_report by itself: what it refuses, and that a refused submit leaves nothing behind. Asked
// of the text before 20261229000870 and of the one of now, with the same answer.

/** The lesson, its reports, their versions and what was audited about them. */
async function traces(tx: Tx, { id }: ReportedLesson) {
  const [row] = await tx<{ traces: string }[]>`select jsonb_build_array(
      (select to_jsonb(l) from public.lessons l where l.id = ${id}),
      (select jsonb_agg(to_jsonb(ls) order by ls.student_id)
         from public.lesson_students ls where ls.lesson_id = ${id}),
      (select jsonb_agg(to_jsonb(r) order by r.id)
         from public.lesson_reports r where r.lesson_id = ${id}),
      (select count(*) from public.lesson_report_versions v
         join public.lesson_reports r on r.id = v.report_id where r.lesson_id = ${id}),
      (select count(*) from public.audit_log a where a.entity_id = ${id} or a.entity_id in
         (select r.id from public.lesson_reports r where r.lesson_id = ${id})))::text as traces`;
  return row?.traces;
}

const lessonOfOne = async (tx: Tx) =>
  reportedLesson(tx, { teacher: await teacherRow(tx), children: [await childRow(tx)] });

test.describe('submit_report refuses', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a report of a lesson that was cancelled or moved', async () => {
    await rolledBack(async (tx) => {
      await keepOld(tx, 'submit_report');
      for (const status of ['cancelled_by_teacher', 'cancelled_by_admin', 'rescheduled']) {
        const lesson = await lessonOfOne(tx);
        await tx`update public.lessons set status = ${status}::text::public.lesson_status
          where id = ${lesson.id}`;
        const before = await traces(tx, lesson);
        const submit = { lesson, of: 0, attendance: 'on_time' } as const;
        const seen = await withBoth(tx, 'submit_report', async (sp, fn) => [
          await outcome(sp, (t) => submitReport(t, submit, fn)),
          await traces(sp, lesson),
        ]);
        const refused = ['P0001 lesson_cancelled', before];
        expect(seen, status).toEqual({ old: refused, now: refused });
      }
    });
  });

  test('a report nobody wrote', async () => {
    await rolledBack(async (tx) => {
      await keepOld(tx, 'submit_report');
      const payload = { report_id: randomUUID(), expected_version: 0, actor: null, report: {} };
      const seen = await withBoth(tx, 'submit_report', async (sp, fn) =>
        outcome(sp, (t) => callSubmit(t, payload, fn)),
      );
      expect(seen).toEqual({ old: 'P0001 report_not_found', now: 'P0001 report_not_found' });
    });
  });

  test('a form opened before the last submit, or one that claims a later one', async () => {
    await rolledBack(async (tx) => {
      const lesson = await lessonOfOne(tx);
      await submitReport(tx, { lesson, of: 0, attendance: 'on_time' });
      const before = await traces(tx, lesson);
      await keepOld(tx, 'submit_report');
      for (const opened of [0, 2]) {
        const submit = { lesson, of: 0, attendance: 'absent', opened } as const;
        const seen = await withBoth(tx, 'submit_report', async (sp, fn) => [
          await outcome(sp, (t) => submitReport(t, submit, fn)),
          await traces(sp, lesson),
        ]);
        const refused = ['P0001 version_conflict', before];
        expect(seen, String(opened)).toEqual({ old: refused, now: refused });
      }
    });
  });
});
