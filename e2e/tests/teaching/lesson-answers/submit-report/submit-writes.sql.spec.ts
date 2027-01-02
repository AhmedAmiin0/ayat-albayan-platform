import { expect, test } from '@playwright/test';
import type { Attendance } from '@ab/catalog';
import { rolledBack, type Tx } from '../../../../support/core/rls';
import {
  childRow,
  ruleRow,
  siblingRow,
  teacherRow,
} from '../../../../support/teaching/lesson-rows';
import {
  keepOld,
  type ReportedLesson,
  reportedLesson,
  type Submit,
  submitReport,
  withBoth,
} from '../../../../support/teaching/seat-lessons';

// submit_report by itself: what every submit writes beside the outcome of the lesson. Asked of the
// text before 20261229000870 and of the one of now, with the same answer.

/** A lesson of a package with a draft report for each of its children, brothers and sisters. */
async function lessonOf(tx: Tx, howMany: number) {
  const teacher = await teacherRow(tx);
  const first = await childRow(tx);
  const children = [first];
  while (children.length < howMany) children.push(await siblingRow(tx, first));
  const rule = await ruleRow(tx, { teacher, package: '8' });
  return reportedLesson(tx, { teacher, rule, children });
}

/** What the versions of the first report say, oldest first, and what was audited about it. */
async function history(tx: Tx, { reports: [report] }: ReportedLesson) {
  const id = report?.id ?? null;
  const versions = await tx`select v.version, v.snapshot ->> 'notes' as notes,
      v.snapshot ->> 'homework' as homework
    from public.lesson_report_versions v where v.report_id = ${id} order by v.version`;
  const audits = await tx<{ action: string }[]>`select a.action from public.audit_log a
    where a.entity = 'lesson_reports' and a.entity_id = ${id}
    order by (a.after ->> 'version')::int`;
  return { versions: versions.map((v) => ({ ...v })), audited: audits.map((a) => a.action) };
}

async function programOf(tx: Tx, { reports: [report] }: ReportedLesson) {
  const [row] = await tx<{ program: string }[]>`select r.program from public.lesson_reports r
    where r.id = ${report?.id ?? null}`;
  return row?.program;
}

/** How each child is marked on the lesson, in the order of the reports. */
async function marks(tx: Tx, { id, reports }: ReportedLesson) {
  const rows = await tx<{ child: string; mark: unknown[] }[]>`select ls.student_id as child,
      jsonb_build_array(ls.attendance, ls.chargeable) as mark
    from public.lesson_students ls where ls.lesson_id = ${id}`;
  return reports.map((r) => rows.find((row) => row.child === r.child)?.mark);
}

test.describe('submit_report writes', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('one version for every submit, each with the text it had', async () => {
    await rolledBack(async (tx) => {
      const lesson = await lessonOf(tx, 1);
      await keepOld(tx, 'submit_report');
      const seen = await withBoth(tx, 'submit_report', async (sp, fn) => {
        const submit = { lesson, of: 0, attendance: 'on_time' } as const;
        await submitReport(sp, { ...submit, form: { notes: 'first', homework: 'page 3' } }, fn);
        await submitReport(sp, { ...submit, form: { notes: 'second' } }, fn);
        return history(sp, lesson);
      });
      const want = {
        versions: [
          { version: 1, notes: 'first', homework: 'page 3' },
          { version: 2, notes: 'second', homework: null },
        ],
        audited: ['submit', 'edit'],
      };
      expect(seen).toEqual({ old: want, now: want });
    });
  });

  test('the program only when the form names one', async () => {
    await rolledBack(async (tx) => {
      const lesson = await lessonOf(tx, 1);
      await tx`update public.lesson_reports set program = 'arabic' where lesson_id = ${lesson.id}`;
      await keepOld(tx, 'submit_report');
      const seen = await withBoth(tx, 'submit_report', async (sp, fn) => {
        const programs = [];
        const forms: Submit['form'][] = [undefined, { program: 'islamic_studies' }, undefined];
        for (const form of forms) {
          await submitReport(sp, { lesson, of: 0, attendance: 'on_time', form }, fn);
          programs.push(await programOf(sp, lesson));
        }
        return programs;
      });
      const want = ['arabic', 'islamic_studies', 'islamic_studies'];
      expect(seen).toEqual({ old: want, now: want });
    });
  });

  test('whether the lesson counts, off the package when excused and back when it is corrected', async () => {
    await rolledBack(async (tx) => {
      const lesson = await lessonOf(tx, 1);
      await keepOld(tx, 'submit_report');
      const seen = await withBoth(tx, 'submit_report', async (sp, fn) => {
        const said: Attendance[] = ['excused', 'on_time', 'excused', 'absent'];
        const after = [];
        for (const attendance of said) {
          await submitReport(sp, { lesson, of: 0, attendance }, fn);
          after.push(...(await marks(sp, lesson)));
        }
        return after;
      });
      const want = [
        ['excused', false],
        ['on_time', true],
        ['excused', false],
        ['absent', true],
      ];
      expect(seen).toEqual({ old: want, now: want });
    });
  });

  test('of two siblings each the own mark, also when the first one is corrected', async () => {
    await rolledBack(async (tx) => {
      const lesson = await lessonOf(tx, 2);
      await keepOld(tx, 'submit_report');
      const seen = await withBoth(tx, 'submit_report', async (sp, fn) => {
        const said: [number, Attendance][] = [
          [0, 'excused'],
          [1, 'on_time'],
          [0, 'late'],
        ];
        const after = [];
        for (const [of, attendance] of said) {
          await submitReport(sp, { lesson, of, attendance }, fn);
          after.push(await marks(sp, lesson));
        }
        return after;
      });
      const [excused, onTime, late] = [
        ['excused', false],
        ['on_time', true],
        ['late', true],
      ];
      const want = [
        [excused, excused],
        [excused, onTime],
        [late, onTime],
      ];
      expect(seen).toEqual({ old: want, now: want });
    });
  });
});
