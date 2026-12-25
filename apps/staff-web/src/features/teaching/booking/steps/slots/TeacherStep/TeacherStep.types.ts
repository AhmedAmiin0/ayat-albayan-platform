import type { BookingDraft } from '@/features/teaching/booking/draft/draft';
import type { BookHint } from '@/features/teaching/booking/hint';

export interface TeacherStepProps {
  draft: BookingDraft;
  /** The teacher another page suggests, picked once the list is there and if she may teach. */
  hint: BookHint | null;
  onChange: (patch: Partial<BookingDraft>) => void;
}
