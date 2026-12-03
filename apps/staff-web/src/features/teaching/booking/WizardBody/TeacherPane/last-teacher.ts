import type { BookingDraft } from '@/features/teaching/booking/draft/draft';
import type { BookHint } from '@/features/teaching/booking/hint';

/** A new trial date names the teacher of the last trial while she is still the one picked. */
export function keepsLastTeacher(draft: BookingDraft, hint: BookHint | null): boolean {
  return Boolean(draft.trialDate) && hint !== null && draft.teacher?.id === hint.teacherId;
}
