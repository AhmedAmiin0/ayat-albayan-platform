import type { Attendance } from '@ab/catalog';
import type { Tx } from '../../core/rls';
import { lessonRow, moment } from '../lesson-rows';
import type { ReportedLesson, ReportedRow, Submit } from './reported-lesson.types';

// A lesson over an hour ago with a draft report for each child, and the submit of one of them as
// the api sends it to submit_report (submitPayload).

const STATUS: Record<Attendance, string> = {
  on_time: 'completed',
  late: 'late',
  excused: 'excused',
  absent: 'no_show',
};

export async function reportedLesson(tx: Tx, row: ReportedRow): Promise<ReportedLesson> {
  const id = await lessonRow(tx, { ...row, at: await moment(tx, '-1 hour') });
  const reports = await tx<{ id: string; child: string }[]>`insert into public.lesson_reports
    (lesson_id, student_id, teacher_id)
    select ${id}::uuid, x.child, ${row.teacher}::uuid from unnest(${row.children}::uuid[])
      with ordinality x(child, n) order by x.n
    returning id, student_id as child`;
  const [rule] = await tx<{ seat: boolean }[]>`select r.counted_on <> 'package' as seat
    from public.lessons l join public.schedule_rules r on r.id = l.rule_id where l.id = ${id}`;
  return { id, seat: rule?.seat ?? false, reports: [...reports] };
}

/** An open private lesson takes the outcome of its first report; else only one child's row. */
const outcomeOf = (o: Submit & { status: string; child: string }) => {
  const own = {
    attendance: o.attendance,
    chargeable: !o.lesson.seat && o.attendance !== 'excused',
  };
  if (o.lesson.seat || o.status !== 'scheduled') return { student: own };
  const change = {
    id: o.lesson.id,
    from_status: o.status,
    to_status: STATUS[o.attendance],
    ...own,
    students: [{ student_id: o.child, ...own }],
  };
  return { lesson_change: { actor: null, changes: [change] } };
};

export async function submitReport(
  tx: Tx,
  { lesson, of, attendance }: Submit,
  fn = 'public.submit_report',
): Promise<void> {
  const report = lesson.reports[of];
  const [now] = await tx<{ status: string; version: number }[]>`select l.status, r.version
    from public.lessons l join public.lesson_reports r on r.lesson_id = l.id
    where r.id = ${report?.id ?? null}`;
  if (!report || !now) throw new Error('no such report');
  const { status, version } = now;
  const payload = {
    report_id: report.id,
    expected_version: version,
    actor: null,
    report: { attendance, version: version + 1, submitted_at: new Date(), edited_at: null },
    ...outcomeOf({ lesson, of, attendance, status, child: report.child }),
  };
  await tx.unsafe(`select ${fn}($1::text::jsonb)`, [JSON.stringify(payload)]);
}

export async function statusOf(tx: Tx, lesson: ReportedLesson): Promise<string | undefined> {
  const [row] = await tx<
    { status: string }[]
  >`select status from public.lessons where id = ${lesson.id}`;
  return row?.status;
}
