import {
  attendanceKind,
  attendanceTableTotals,
  teacherAttendanceKind,
  type AttendanceTableRow,
  type StudentAttendanceTable,
} from '@ab/shared';
import { monthRangeIn, RIYADH_TZ, zonedPartsIn } from '@ab/time';
import { maskBody } from '@/common/rules/phone-mask';
import { isTrialLesson } from '@/modules/finance/subscriptions';
import { moveOf, reasonShown, tookOver, type AttendanceReader } from './lesson-row-notes';
import type { AttendanceLessonRow, AttendanceReportRow } from './student-attendance.rows';
import { rowReport, type ReportWindow } from './teacher-row-report';

const KIND_OF = { staff: attendanceKind, teacher: teacherAttendanceKind } as const;

/** People type numbers into a reason, and a teacher never reads a family's phone. */
const TEXT_OF: Record<AttendanceReader, (text: string) => string> = {
  staff: (text) => text,
  teacher: maskBody,
};

/** "YYYY-MM" of an instant in a zone (Riyadh for staff, the teacher's own zone for her). */
export const monthIn = (at: Date, tz: string): string => zonedPartsIn(at, tz).date.slice(0, 7);

/** The lessons read for a month: its bounds in `tz`, never past `now` (only started lessons). */
export function attendanceWindow(
  month: string,
  now: Date,
  tz: string = RIYADH_TZ,
): { from: Date; to: Date } {
  const { from, to } = monthRangeIn(month, tz);
  return { from, to: to.getTime() < now.getTime() ? to : now };
}

/** `reportId`: the student's submitted report of the lesson; it opens for any student. */
interface RowOptions {
  reportId: string | null;
  reader: AttendanceReader;
}

/** A lesson read without the student's own row is no trial of theirs. */
const NO_PLACE = { chargeable: true, counted: true };

/** One lesson as a log row (no `report` key: the teacher's table adds it). */
function rowOf(l: AttendanceLessonRow, o: RowOptions): AttendanceTableRow {
  const own = l.own[0];
  const attendance = own?.attendance ?? null;
  const text = (typed: string | null) => typed && TEXT_OF[o.reader](typed);
  const moved = moveOf(l);
  return {
    lesson_id: l.id,
    starts_at: new Date(l.starts_at).toISOString(),
    duration_min: Math.round((Date.parse(l.ends_at) - Date.parse(l.starts_at)) / 60_000),
    teacher_name: l.teacher?.display_name_ar ?? null,
    status: l.status,
    attendance,
    kind: KIND_OF[o.reader](l.status, attendance),
    report_sent: o.reportId !== null,
    report_id: o.reportId,
    cancel_reason: reasonShown[o.reader](l) ? text(l.cancel_reason) : null,
    is_trial: isTrialLesson(l, own ?? NO_PLACE),
    is_makeup: l.makeup_of_id !== null,
    is_rescheduled: l.rescheduled_from_id !== null && !tookOver(l),
    ...moved,
    move_reason: text(moved.move_reason),
  };
}

/** Without `with=` a lesson given to a stand-in reads as one that is closed. */
export const asAsked = <R extends AttendanceTableRow>(rows: readonly R[], asked: boolean): R[] =>
  rows.map((row) => (asked ? row : { ...row, given_to_stand_in: undefined }));

/** Only the teacher's rows carry `report` (write / edit / view); staff rows never do. */
const REPORT_OF: Record<
  AttendanceReader,
  (r: AttendanceReportRow | undefined, w: ReportWindow) => Pick<AttendanceTableRow, 'report'>
> = {
  staff: () => ({}),
  teacher: (r, w) => ({ report: r === undefined ? null : rowReport(r, w) }),
};

/** Her next lessons with the student (the file head, docs/47): oldest first, no kind, no report. */
export function upcomingRows(lessons: readonly AttendanceLessonRow[]): AttendanceTableRow[] {
  const rows = lessons.map((l) => {
    const row = rowOf(l, { reportId: null, reader: 'teacher' });
    return { ...row, kind: null };
  });
  return rows.sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
}

/** Every month (in `tz`) with a lesson that started, and the current one, newest first. */
export function monthsOf(starts: readonly string[], now: Date, tz: string = RIYADH_TZ): string[] {
  const months = new Set([monthIn(now, tz), ...starts.map((s) => monthIn(new Date(s), tz))]);
  return [...months].sort().reverse();
}

interface TableInput {
  month: string;
  lessons: readonly AttendanceLessonRow[];
  reports: readonly AttendanceReportRow[];
  starts: readonly string[];
  mine: boolean;
  /** Default: Riyadh, staff (the admin's and sales' table). */
  tz?: string;
  reader?: AttendanceReader;
  /** The teacher's report edit window (settings.report_teacher_edit_minutes); default 0. */
  minutes?: number;
}

/** The teacher's totals count an auto-held lesson (unmarked) as unmarked, never held. */
const forTotals = (row: AttendanceTableRow): Pick<AttendanceTableRow, 'status' | 'attendance'> =>
  row.kind === 'unmarked' ? { status: 'scheduled', attendance: null } : row;

/** Never money or a link. */
export function toAttendanceTable(input: TableInput, now: Date): StudentAttendanceTable {
  const { tz = RIYADH_TZ, reader = 'staff', minutes = 0 } = input;
  const reportOf = new Map(input.reports.map((r) => [r.lesson_id, r]));
  const past = input.lessons.filter((l) => Date.parse(l.starts_at) < now.getTime());
  const items = past.map((l) => {
    const report = reportOf.get(l.id);
    const row = rowOf(l, { reportId: report?.id ?? null, reader });
    return { ...row, ...REPORT_OF[reader](report, { now, minutes }) };
  });
  items.sort((a, b) => Date.parse(b.starts_at) - Date.parse(a.starts_at));
  // A lesson a stand-in holds counts once, on the stand-in's row.
  const counted = items.filter((row) => !row.given_to_stand_in);
  const totals = attendanceTableTotals(counted.map(forTotals));
  const months = monthsOf(input.starts, now, tz);
  return { month: input.month, months, items, totals, mine: input.mine };
}
