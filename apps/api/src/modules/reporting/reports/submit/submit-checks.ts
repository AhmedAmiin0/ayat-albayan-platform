import type { Attendance, Program } from '@ab/catalog';
import { badRequest } from '@/common/http/errors';
import type { ReportLessonRow, ReportLessonStudent } from '@/modules/reporting/reports/report-row';

/** A submit needs the attendance, and a program unless the report already has one. */
export function submitAttendance(
  form: { attendance: Attendance | null | undefined; program: Program | undefined },
  reportProgram: Program | null,
): Attendance {
  if (!form.attendance) throw badRequest('missing_attendance');
  if (!form.program && !reportProgram) throw badRequest('missing_program');
  return form.attendance;
}

/** The names the follow-up messages show; empty when the lesson no longer has them. */
export function followUpNames(
  lesson: Pick<ReportLessonRow, 'teacher'>,
  current: ReportLessonStudent | null,
): { student: string; teacher: string } {
  return {
    student: current?.student?.name ?? '',
    teacher: lesson.teacher?.display_name_ar ?? '',
  };
}
