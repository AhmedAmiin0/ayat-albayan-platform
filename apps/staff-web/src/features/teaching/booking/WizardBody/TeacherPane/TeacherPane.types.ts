import type { BookingDraft } from '@/features/teaching/booking/draft/draft';
import type { BookHint } from '@/features/teaching/booking/hint';

export interface TeacherPaneProps {
  draft: BookingDraft;
  hint: BookHint | null;
  patch: (patch: Partial<BookingDraft>) => void;
}
