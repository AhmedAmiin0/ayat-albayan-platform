import type { StudentRef, TrialDateResult, StudentLabel as PickedStudent } from '@ab/shared';
import type { BookingResult } from '@ab/schedule';
import type { BookingDraft, StepKey } from '@/features/teaching/booking/draft/draft';
import type { BookHint } from '@/features/teaching/booking/hint';

export interface WizardBodyProps {
  step: StepKey;
  draft: BookingDraft;
  patch: (patch: Partial<BookingDraft>) => void;
  /** The student the wizard opened for (profile entry), else null. */
  primary: PickedStudent | null;
  siblings: readonly StudentRef[];
  onOpenStudent: (id: string) => void;
  hint: BookHint | null;
  /** From a missed lesson's drawer: the makeup step preselects it. */
  missedLessonId: string | undefined;
  onGoto: (step: StepKey) => void;
  onBooked: (result: BookingResult) => void;
  onTrialDone?: ((result: TrialDateResult) => void) | undefined;
}
