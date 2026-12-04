import type { LessonView } from '@ab/schedule';
import { t } from '@ab/mobile-kit';
import { lengthOf, type EditState } from './edit-time-body';

/** A correction leaves attendance and status alone, so it says what else changes and what not. */
export function correctNotes(
  lesson: LessonView,
  state: EditState,
  payoutLocked: boolean,
): string[] {
  const payoutMoves = !payoutLocked && state.durationMin !== lengthOf(lesson);
  const reasonMissing = state.reason.trim() === '';
  return [
    t.editTime.heldNote,
    ...(payoutMoves ? [t.editTime.payoutWarn] : []),
    t.editTime.pdfRefresh,
    ...(reasonMissing ? [t.editTime.error.reason_required] : []),
  ];
}
