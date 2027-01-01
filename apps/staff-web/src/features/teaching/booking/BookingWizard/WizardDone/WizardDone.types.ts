import type { BookingResult } from '@ab/schedule';
import type { TrialDateResult } from '@ab/shared';
import type { BookingDraft } from '@/features/teaching/booking/draft/draft';

export interface WizardDoneProps {
  /** As it was sent: a list read again afterwards takes nothing from a finished booking. */
  sent: BookingDraft;
  booked: BookingResult | null;
  trialDone: TrialDateResult | null;
}
