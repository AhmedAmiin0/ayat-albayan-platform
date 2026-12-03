import type { RouteOwner as BookingMode } from '@ab/catalog';
import type { StudentLabel as PickedStudent } from '@ab/shared';
import type { BookingDraft } from '@/features/teaching/booking/draft/draft';
import type { BookHint } from '@/features/teaching/booking/hint';
import type { TrialStudentFacts } from '@/features/teaching/booking/trial-date/dialog/draft';

export interface TrialDateDialogProps {
  student: PickedStudent;
  /** admin (the student file) or sales (the family chat): the booking base and the override. */
  mode: BookingMode;
  /** The admin's profile: program, teacher preference and zone; sales: none. */
  facts?: TrialStudentFacts | undefined;
  onClose: () => void;
}

export interface TrialStart {
  draft: BookingDraft;
  hint: BookHint | null;
}
