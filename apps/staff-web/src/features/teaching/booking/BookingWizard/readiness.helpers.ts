import { t } from '@ab/web-kit';
import {
  stepReady,
  type BookingDraft,
  type StepKey,
} from '@/features/teaching/booking/draft/draft';

interface OpenStep {
  step: StepKey;
  /** The booking opened for nobody on file: the student is typed in. */
  isLeadPath: boolean;
  /** The assistant's course leaves the slot step only over a clean series check. */
  isClean: boolean;
}

/** The line under a step that is not filled yet. */
const UNFILLED: Partial<Record<StepKey, string>> = { students: t.booking.fillRequired };

const needsCheck = (draft: BookingDraft, { step, isClean }: OpenStep): boolean =>
  step === 'slot' && draft.course !== null && !isClean;

/** Whether «next» is open for the step, and the line that says what is missing. */
export function readinessOf(draft: BookingDraft, open: OpenStep) {
  const isFilled = stepReady(draft, open.step);
  if (!isFilled)
    return { isReady: false, missing: open.isLeadPath ? UNFILLED[open.step] : undefined };
  const isUnchecked = needsCheck(draft, open);
  return { isReady: !isUnchecked, missing: isUnchecked ? t.booking.courseNeedsCheck : undefined };
}
