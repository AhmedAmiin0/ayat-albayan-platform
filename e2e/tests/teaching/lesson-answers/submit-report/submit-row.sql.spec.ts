import { expect, test } from '@playwright/test';
import { GRADES } from '@ab/catalog';
import { rolledBack, type Tx, userId } from '../../../../support/core/rls';
import { USERS } from '../../../../support/core/users';
import { childRow, teacherRow } from '../../../../support/teaching/lesson-rows';
import {
  callSubmit,
  keepOld,
  reportedLesson,
  withBoth,
} from '../../../../support/teaching/seat-lessons';

// submit_report by itself: the whole row of a report after a submit, what is kept of it and who is
// named for it. Asked of the text before 20261229000870 and of the one of now.

const TEXTS = [
  'recited',
  'new_memorization',
  'revision',
  'theory',
  'notes',
  'homework',
  'next_plan',
];
const GRADED = [
  'grade_recitation',
  'grade_memorization',
  'grade_revision',
  'grade_tajweed',
  'grade_engagement',
  'grade_commitment',
  'grade_overall',
];

/** Seven columns share five grades: any two of them differ in one of the two forms. */
const PLACE = [(i: number) => i % GRADES.length, (i: number) => Math.floor(i / GRADES.length)];

type Row = Record<string, unknown>;

/** Every column a form fills, each with words of its own. */
const formOf = (place: (i: number) => number): Row => ({
  attendance: 'late',
  program: 'arabic',
  ...Object.fromEntries(TEXTS.map((column) => [column, `${column} ${place(1)}`])),
  ...Object.fromEntries(GRADED.map((column, i) => [column, GRADES[place(i)]])),
});

async function reportRow(tx: Tx, id: string): Promise<Row> {
  const [row] = await tx<{ report: Row }[]>`select to_jsonb(r) as report
    from public.lesson_reports r where r.id = ${id}`;
  if (!row) throw new Error('no such report');
  return row.report;
}

/** A report whose paper failed, with the times of a form as the database writes them. */
async function failedPaper(tx: Tx) {
  const children = [await childRow(tx)];
  const { reports } = await reportedLesson(tx, { teacher: await teacherRow(tx), children });
  const id = reports[0]?.id ?? '';
  await tx`update public.lesson_reports set pdf_status = 'failed', pdf_error = 'no paper',
    pdf_path = 'reports/of-before.pdf', sent_at = now() - interval '3 hours' where id = ${id}`;
  const [times] = await tx<Row[]>`select to_jsonb(now() - interval '2 hours') as submitted_at,
    to_jsonb(now() - interval '1 hour') as edited_at`;
  return { id, before: await reportRow(tx, id), times: { ...times } };
}

/** What was kept of the submit that wrote `version`: the snapshot and the line of the audit. */
async function kept(tx: Tx, id: string, version: number) {
  const rows = await tx<Row[]>`select v.snapshot, v.created_by, a.actor_id, a.before, a.after
    from public.lesson_report_versions v join public.audit_log a
      on a.entity = 'lesson_reports' and a.entity_id = v.report_id
        and a.after ->> 'version' = v.version::text
    where v.report_id = ${id} and v.version = ${version}`;
  return rows.map((row) => ({ ...row }));
}

test('submit_report writes the whole form, leaves the rest and names the author', async () => {
  test.skip(test.info().project.name !== 'desktop', 'database only: one run');
  await rolledBack(async (tx) => {
    const { id, before, times } = await failedPaper(tx);
    const actor = await userId(tx, USERS.teacher.email);
    const forms = PLACE.map((place, i) => ({ ...formOf(place), ...times, version: i + 1 }));
    await keepOld(tx, 'submit_report');
    const seen = await withBoth(tx, 'submit_report', async (sp, fn) => {
      const steps = [];
      for (const report of forms) {
        const payload = { report_id: id, expected_version: report.version - 1, actor, report };
        const answer = await callSubmit(sp, payload, fn);
        const row = await reportRow(sp, id);
        steps.push({ answer, row, kept: await kept(sp, id, report.version) });
      }
      return steps;
    });
    // One round for both: the second submit finds the paper of the first still asked for.
    const paper = { pdf_status: 'pending', pdf_error: null, paper_round: 1 };
    const fresh = { status: 'submitted', ...paper };
    const rows = [before, ...forms.map((form) => ({ ...before, ...form, ...fresh }))];
    const want = rows.slice(1).map((row, i) => ({
      answer: row,
      row,
      kept: [{ snapshot: row, created_by: actor, actor_id: actor, before: rows[i], after: row }],
    }));
    expect(seen).toEqual({ old: want, now: want });
  });
});
