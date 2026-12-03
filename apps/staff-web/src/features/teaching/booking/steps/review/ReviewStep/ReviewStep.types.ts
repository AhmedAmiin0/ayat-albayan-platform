import type { RouteOwner } from '@ab/catalog';
import type { StudentRef } from '@ab/shared';
import type { BookingResult } from '@ab/schedule';
import type { BookingDraft } from '@/features/teaching/booking/draft/draft';
import type { SeriesCheckResult } from '@/features/teaching/booking/steps/review/SeriesCheck';
import type { conflictsOf } from '@/features/teaching/schedule';

export interface ReviewStepProps {
  draft: BookingDraft;
  onMeetingLink: (link: string) => void;
  onChangeSlot: () => void;
  /** An invoice error (required, wrong file, expired chat media): back to the invoice step. */
  onInvoice: () => void;
  onBooked: (result: BookingResult) => void;
  /** Lead path duplicate: book the existing student, or create the new one anyway (force). */
  onPatch: (patch: Partial<BookingDraft>) => void;
}

export interface ReviewStepState {
  mode: RouteOwner;
  course: boolean;
  teacherTz: string | undefined;
  series: SeriesCheckResult;
  pending: boolean;
  error: Error | null;
  conflicts: ReturnType<typeof conflictsOf>;
  duplicates: StudentRef[] | null;
  /** The first lesson passed while the review was open: back to the slots. */
  past: boolean;
  /** A missing, wrong or expired invoice is fixed on the invoice step, not here. */
  backToInvoice: boolean;
  showError: boolean;
  showCourseCheck: boolean;
  showSubmit: boolean;
  submitDisabled: boolean;
  onOverride: ((reason: string) => void) | undefined;
  onSubmit: () => void;
  onUseStudent: (s: StudentRef) => void;
  onNewStudent: () => void;
  onPastSlot: () => void;
  onFixInvoice: () => void;
}
