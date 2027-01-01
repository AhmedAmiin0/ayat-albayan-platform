import { isCurrentStudent } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import type { StudentListItem } from '@ab/shared';

/** Same rule as the web list: a current student with no teacher (R-MOB-02). */
export function studentNote(
  row: Pick<StudentListItem, 'teacher_name' | 'man_name' | 'status'>,
): string | null {
  const isTaught = row.teacher_name !== null || Boolean(row.man_name);
  return isCurrentStudent(row.status) && !isTaught ? t.alerts.needsTeacher : null;
}
