import type { ReportSummaryView } from '@ab/shared';
import { t } from '@ab/mobile-kit';

/** The overall grade or, without grades, the attendance; null when neither was recorded. */
export function gradeOrAttendance(
  r: Pick<ReportSummaryView, 'grade_overall' | 'attendance'>,
): string | null {
  if (r.grade_overall) return t.enums.grade[r.grade_overall];
  return r.attendance ? t.enums.attendance[r.attendance] : null;
}
