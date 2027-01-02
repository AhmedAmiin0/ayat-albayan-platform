import type { Step, StepInput } from '@/modules/finance/stripe/renewals/renewals.types';
import type { RenewalCase } from '@/modules/finance/stripe/renewals/store';

/** One open row in one run. */
export interface Turn {
  input: StepInput;
  found: RenewalCase;
}

export type CloseStep = Extract<Step, { do: 'close' }>;
/** The steps that carry nothing but their name. */
export type PlainStep = Exclude<Step, { why: string } | { to: unknown }>['do'];
