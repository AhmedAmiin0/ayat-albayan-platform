import type { Tables } from '@ab/db';
import type { Step, StepInput } from '@/modules/finance/stripe/renewals/renewals.types';

/** One of our messages to the family, as its arrival is read. */
export type SentMessage = Pick<
  Tables<'messages'>,
  'status' | 'error_code' | 'error_text' | 'expires_at'
>;

/** One line of a behaviour table (docs/30 §6): the step when it holds, else null. */
export type StepRule = (i: StepInput) => Step | null;
