import { attendanceSchema, lessonStatusSchema } from '@ab/catalog';
import { z } from 'zod';
import type { Tx } from '../../core/rls';
import { lessonRow, moment } from '../lesson-rows';
import type { ReportedLesson, ReportedRow, Submit } from './reported-lesson.types';

// A lesson over an hour ago with a draft report for each child, and the submit of one of them as
// the api sends it to submit_report (submitPayload).

const STATUS = z.record(attendanceSchema, lessonStatusSchema).readonly().decode({
  on_time: 'completed',
  late: 'late',
  excused: 'excused',
  absent: 'no_show',
});

export async function reportedLesson(tx: Tx, row: ReportedRow): Promise<ReportedLesson> {
  const id = await lessonRow(tx, { ...row, at: await moment(tx, '-1 hour') });
  const reports = await tx<{ id: string; child: string }[]>`insert into public.lesson_reports
    (lesson_id, student_id, teacher_id)
    select ${id}::uuid, x.child, ${row.teacher}::uuid from unnest(${row.children}::uuid[])
      with ordinality x(child, n) order by x.n
    returning id, student_id as child`;
  const [rule] = await tx<{ seat: boolean }[]>`select r.counted_on <> 'package' as seat
    from public.lessons l join public.schedule_rules r on r.id = l.rule_id where l.id = ${id}`;
  const families = await tx`select distinct s.guardian_id from public.students s
    where s.id = any(${row.children}::uuid[])`;
  const seat = rule?.seat ?? false;
  return { id, seat, ownOnly: seat || families.length > 1, reports: [...reports] };
}

/** An open lesson of one family takes the outcome of its first report; else one child’s row only. */
const outcomeOf = (o: Submit & { status: string; child: string }) => {
  const own = {
    attendance: o.attendance,
    chargeable: !o.lesson.seat && o.attendance !== 'excused',
  };
  if (o.lesson.ownOnly || o.status !== 'scheduled') return { student: own };
  const change = {
    id: o.lesson.id,
    from_status: o.status,
    to_status: STATUS[o.attendance],
    ...own,
    students: [{ student_id: o.child, ...own }],
  };
  return { lesson_change: { actor: o.actor ?? null, changes: [change] } };
};

const NOW = 'public.submit_report';

/** The bare call and the row it answers; `submitReport` fills the payload for a report. */
export async function callSubmit(tx: Tx, payload: object, fn = NOW): Promise<unknown> {
  const [row] = await tx.unsafe<{ report: unknown }[]>(`select ${fn}($1::text::jsonb) as report`, [
    JSON.stringify(payload),
  ]);
  return row?.report;
}

async function reportNow(tx: Tx, lesson: ReportedLesson, of: number) {
  const report = lesson.reports[of];
  const [now] = await tx<{ status: string; version: number }[]>`select l.status, r.version
    from public.lessons l join public.lesson_reports r on r.lesson_id = l.id
    where r.id = ${report?.id ?? null}`;
  if (!report || !now) throw new Error('no such report');
  return { ...report, ...now };
}

export async function submitReport(
  tx: Tx,
  { lesson, of, attendance, form, opened, read, actor }: Submit,
  fn = NOW,
): Promise<void> {
  const { id, child, status, version } = await reportNow(tx, lesson, of);
  const payload = {
    report_id: id,
    expected_version: opened ?? version,
    actor: actor ?? null,
    report: {
      ...form,
      attendance,
      version: version + 1,
      submitted_at: new Date(),
      edited_at: null,
    },
    ...outcomeOf({ lesson, of, attendance, actor, status: read ?? status, child }),
  };
  await callSubmit(tx, payload, fn);
}

/** The same reports, sent in every order. */
export const everyOrder = <T>(reports: readonly T[]): T[][] =>
  reports.length === 0
    ? [[]]
    : reports.flatMap((first, i) =>
        everyOrder(reports.filter((_, at) => at !== i)).map((rest) => [first, ...rest]),
      );

export async function statusOf(tx: Tx, lesson: ReportedLesson): Promise<string | undefined> {
  const [row] = await tx<
    { status: string }[]
  >`select status from public.lessons where id = ${lesson.id}`;
  return row?.status;
}
