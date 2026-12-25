import type { StudentRef, StudentLabel as PickedStudent } from '@ab/shared';
import type { BookingDraft } from '@/features/teaching/booking/draft/draft';
import type { BookHint } from '@/features/teaching/booking/hint';
import type { OpenedDraft } from '@/features/teaching/booking/wizard-draft';

/** Back on the first step returns to the caller's screen. */
export interface WizardExit {
  label: string;
  onExit: () => void;
}

export interface BookingWizardProps extends OpenedDraft {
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
  /** Absent means none. */
  exit?: WizardExit | undefined;
}
