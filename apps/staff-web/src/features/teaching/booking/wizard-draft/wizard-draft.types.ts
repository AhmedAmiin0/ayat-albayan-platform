import type { BookingDraft, StepKey } from '@/features/teaching/booking/draft/draft';

export interface WizardProgress {
  draft: BookingDraft;
  step: StepKey;
  booked: boolean;
}

export interface OpenedDraft {
  initial: BookingDraft;
  /** The step to open on (a kept sales draft, docs/20 W9); absent = the first step. */
  initialStep?: StepKey | undefined;
  /** Every draft / step change, and `booked` once it is made (the sales chat keeps the draft). */
  onProgress?: ((progress: WizardProgress) => void) | undefined;
}
