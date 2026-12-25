import type { StepKey } from '@/features/teaching/booking/draft/draft';

export interface BookingStepsProps {
  steps: readonly StepKey[];
  step: StepKey;
}
