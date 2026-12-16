import type { StudentLabel } from '@ab/shared';
import { t } from '@ab/web-kit';

const labelOf = (student: StudentLabel | null) => ({
  studentId: student?.id ?? '',
  studentName: student?.name ?? '',
});

/** What the dialog shows of the picked student and of a save in flight. */
export function dialogView(student: StudentLabel | null, saving: boolean) {
  return {
    ...labelOf(student),
    saveBlocked: student === null || saving,
    saveLabel: saving ? t.common.saving : t.common.save,
  };
}
