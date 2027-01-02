import { isClosedLesson } from '@ab/schedule';
import type {
  AttendanceTableRow,
  StudentAttendanceTable,
  TeacherAttendanceTable,
} from '@ab/shared';
import type { ReportLeftRow } from '@/modules/sales/sales-students/attendance/student-attendance.rows';

const isDue = (row: AttendanceTableRow): boolean => row.report_sent && !isClosedLesson(row.status);

/** The lessons that look finished in this student's log: their own report is sent. */
export const sentLessonIds = (table: StudentAttendanceTable): string[] =>
  table.items.filter(isDue).map((row) => row.lesson_id);

/** Adds `reports_left` to the rows whose lesson still waits for another student's report. */
export function withReportsLeft(
  table: StudentAttendanceTable,
  rows: readonly ReportLeftRow[],
): TeacherAttendanceTable {
  const leftOf = (lessonId: string) =>
    rows.flatMap((r) => (r.lesson_id === lessonId && r.student ? [r.student] : []));
  const items = table.items.map((row) => {
    const left = leftOf(row.lesson_id);
    return left.length > 0 ? { ...row, reports_left: left } : row;
  });
  return { ...table, items };
}
