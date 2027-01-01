import { type APIRequestContext, expect } from '@playwright/test';
import type { Attendance } from '@ab/catalog';
import { REPORT_RUBRICS, reportFormResponseSchema } from '@ab/shared';
import { seedFamily, withSql } from '../../core/schedule';
import { apiAs, seedFlowTeacher } from '../lesson-flow';
import { lessonRow, moment } from '../lesson-rows';
import type { GroupOutcome, RunningGroup } from './running-group.types';
import { seatRule } from './seat-rows';

// Committed, for the specs that call the api: its teacher is paid 50 for the whole group.

export async function runningGroup(tag: string): Promise<RunningGroup> {
  const { teacherId: teacher, token } = await seedFlowTeacher(`run-${tag}`);
  const { studentIds: children } = await seedFamily(`أم ${tag}`, [`بنت ${tag}`, `ولد ${tag}`]);
  const lesson = await withSql((sql) =>
    sql.begin(async (tx) => {
      const { id: rule } = await seatRule(tx, { teacher, payFixed: 5_000 });
      return lessonRow(tx, { teacher, rule, at: await moment(tx, '-10 minutes'), children });
    }),
  );
  return { token, lesson, first: children[0] ?? '', second: children[1] ?? '' };
}

const GRADED = {
  grades: Object.fromEntries(REPORT_RUBRICS.map((r) => [r, 'very_good'])),
  overall: 'very_good',
  recited: 'الفاتحة',
  newMemorization: 'الملك 1-5',
  revision: 'جزء عم',
  notes: 'ممتازة',
  homework: 'الملك 6-10',
};
const FORM: Partial<Record<Attendance, object>> = { on_time: GRADED, late: GRADED };

/** Sends one child's report the way the form does: open it (a draft), then submit. */
export async function sendReport(
  request: APIRequestContext,
  { token, lesson }: RunningGroup,
  { child, attendance }: { child: string; attendance: Attendance },
): Promise<void> {
  const call = apiAs(request, token);
  const opened = await call('get', `/lessons/${lesson}/report-form`);
  const form = reportFormResponseSchema.parse(await opened.json());
  const report = form.entries.find((e) => e.student.id === child)?.report;
  if (!report) throw new Error('the child is not on the form');
  const body = { attendance, expectedVersion: report.version, ...FORM[attendance] };
  const sent = await call('post', `/reports/${report.id}/submit`, body);
  expect(sent.status(), await sent.text()).toBe(200);
}

export const outcomeOf = (lesson: string): Promise<GroupOutcome> =>
  withSql(async (sql) => {
    const [row] = await sql<GroupOutcome[]>`select l.status,
        (select jsonb_object_agg(ls.student_id,
                 jsonb_build_object('attendance', ls.attendance, 'chargeable', ls.chargeable))
         from public.lesson_students ls where ls.lesson_id = l.id) as children,
        (select e.amount::text from public.teacher_session_earnings e
         where e.lesson_id = l.id) as pays
      from public.lessons l where l.id = ${lesson}`;
    if (!row) throw new Error('lesson not found');
    return row;
  });
