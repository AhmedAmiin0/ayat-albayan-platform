import type { StudentRef, StudentLabel as PickedStudent } from '@ab/shared';
import type { BookingDraft, StepKey } from '@/features/teaching/booking/draft/draft';
import type { BookHint } from '@/features/teaching/booking/hint';

export interface BookingWizardProps {
  initial: BookingDraft;
  /** The student the wizard opened for (profile entry), else null. */
  primary: PickedStudent | null;
  siblings: readonly StudentRef[];
  /** Reopens /admin/book for another student; the booking type picked so far rides along. */
  onOpenStudent: (id: string, kind?: BookingDraft['kind']) => void;
  /** From a calendar free gap: that teacher, then that start, preselected. */
  hint?: BookHint | null;
  /** For the page title, which says trial only while it is the trial. */
  onChoice?: (choice: Pick<BookingDraft, 'kind' | 'pkg'>) => void;
  /** From a missed lesson's drawer: the makeup's missed-lesson step preselects it (R-SCH-10). */
  missedLessonId?: string | undefined;
  /** Back on the first step returns to the caller's screen; absent means none. */
  exit?: { label: string; onExit: () => void } | undefined;
  /** The step to open on (a kept sales draft, docs/20 W9); absent = the first step. */
  initialStep?: StepKey | undefined;
  /** Every draft / step change, and `booked` once booked (the sales chat keeps the draft). */
  onProgress?: ((p: { draft: BookingDraft; step: StepKey; booked: boolean }) => void) | undefined;
}
