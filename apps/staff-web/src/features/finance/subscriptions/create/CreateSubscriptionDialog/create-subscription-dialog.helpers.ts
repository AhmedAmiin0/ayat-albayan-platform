import type { SubscriptionPricing } from '@ab/money';
import type { StudentLabel } from '@ab/shared';
import { t } from '@ab/web-kit';

const labelOf = (student: StudentLabel | null) => ({
  studentId: student?.id ?? '',
  studentName: student?.name ?? '',
});

interface DialogState {
  student: StudentLabel | null;
  saving: boolean;
  /** Null while no length is chosen: there is no price to save. */
  pricing: SubscriptionPricing | null;
}

/** What the dialog shows of the picked student and of a save in flight. */
export function dialogView({ student, saving, pricing }: DialogState) {
  return {
    ...labelOf(student),
    quoted: student && pricing && { studentId: student.id, pricing },
    saveBlocked: student === null || saving || pricing === null,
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
