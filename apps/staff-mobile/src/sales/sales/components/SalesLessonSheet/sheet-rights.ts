import { canSalesConfirm, type SalesScheduleLesson } from '@ab/shared';
import { offersCancel, salesCancelRights } from '@/sales/sales/lesson-actions/cancel-by';
import { canChangeLesson } from '@/sales/sales/lesson-actions/lesson-actions-api';
import type { SheetRights } from './SalesLessonSheet.types';

type Permission = 'lessons.reschedule' | 'lessons.cancel';

const NONE: SheetRights = { moves: false, cancels: false, confirmable: false };

/** What the sheet offers on `lesson`; nothing while no lesson is open. */
export function sheetRights(
  lesson: SalesScheduleLesson | null,
  input: { now: Date; can: (key: Permission) => boolean; holdsConfirm: boolean; required: boolean },
): SheetRights {
  if (!lesson) return NONE;
  const { now, can, required } = input;
  const cancelInput = { now, holds: can('lessons.cancel'), required };
  return {
    moves: canChangeLesson(lesson, { now, can }).reschedule,
    cancels: offersCancel(salesCancelRights(lesson, cancelInput)),
    // Confirm only while settings.lesson_confirmation_required is on.
    confirmable: required && canSalesConfirm(lesson, { now, holds: input.holdsConfirm }),
  };
}

/** Read-only when the sheet offers nothing and no confirm just landed. */
export const isReadOnly = (r: SheetRights, justConfirmed: boolean) =>
  !r.moves && !r.cancels && !r.confirmable && !justConfirmed;
