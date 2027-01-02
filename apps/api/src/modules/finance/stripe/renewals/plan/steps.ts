import type { RenewalWhy } from '@ab/shared';
import type { RenewalRow, Step, StepInput } from '@/modules/finance/stripe/renewals/renewals.types';
import type { StepRule } from './plan.types';

export const WAIT: Step = { do: 'wait' };

/** Closes without a word to anybody. */
export const close = (why: string): Step => ({ do: 'close', why });

/** Closes, and the assistant hears the same reason. */
export const closeAndTell = (why: RenewalWhy): Step => ({ do: 'close', why, tell: why });

export const when =
  (holds: (i: StepInput) => boolean, step: Step): StepRule =>
  (i) =>
    holds(i) ? step : null;

/** The first line that holds decides. */
export const firstOf =
  (rules: readonly StepRule[]): StepRule =>
  (i) =>
    rules.reduce<Step | null>((step, rule) => step ?? rule(i), null);

/** Tells a reason once; only the last one told is stored. */
export const tellOnce = (row: RenewalRow, why: RenewalWhy): Step =>
  row.told_why === why ? WAIT : { do: 'tell', why };
