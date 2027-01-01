import { isCurrentStudent } from '@ab/shared';
import { t } from '@ab/web-kit';
import type { StudentListItem } from '@ab/shared';

/** Only what the Phase 1 list API backs: a current student whom nobody teaches needs the admin. */
export function studentNote(
  row: Pick<StudentListItem, 'teacher_name' | 'man_name' | 'status'>,
): string | null {
  const isTaught = row.teacher_name !== null || Boolean(row.man_name);
  return isCurrentStudent(row.status) && !isTaught ? t.alerts.needsTeacher : null;
}
