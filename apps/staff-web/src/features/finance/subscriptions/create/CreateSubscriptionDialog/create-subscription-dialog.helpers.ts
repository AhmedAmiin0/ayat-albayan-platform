import type { StudentLabel } from '@ab/shared';
import { t } from '@ab/web-kit';

const labelOf = (student: StudentLabel | null) => ({
  studentId: student?.id ?? '',
  studentName: student?.name ?? '',
});

interface DialogState {
  student: StudentLabel | null;
  saving: boolean;
  /** No length is chosen: there is no price to save. */
  open: boolean;
}

/** What the dialog shows of the picked student and of a save in flight. */
export function dialogView({ student, saving, open }: DialogState) {
  return {
    ...labelOf(student),
    saveBlocked: student === null || saving || open,
    saveLabel: saving ? t.common.saving : t.common.save,
  };
}

/**
 * The open-package cancel sheet: closing it, or a cancel that went through, which also clears
 * the refused save so the admin can save again.
 */
export const cancelControls = (setCancelId: (id: string | null) => void, reset: () => void) => ({
  closeCancel: () => setCancelId(null),
  cancelled: () => {
    setCancelId(null);
    reset();
  },
});
