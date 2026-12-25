import { t } from '@ab/web-kit';
import type { StepKey } from '@/features/teaching/booking/draft/draft';

/** Each booking step by its name, in order. */
export const stepNames = (steps: readonly StepKey[]): string[] =>
  steps.map((key) => t.booking.steps[key]);
