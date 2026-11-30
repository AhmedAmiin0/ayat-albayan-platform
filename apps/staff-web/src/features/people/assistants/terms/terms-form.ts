import {
  termsFormOf,
  termsToInput,
  type TermsErrors,
  type TermsForm,
  type TermsRules,
} from '@ab/client-core';
import type { AssistantTermsInput, AssistantTermsView } from '@ab/money';
import { paidAtDay } from '@/features/finance/payments';

// The terms form lives in @ab/client-core (docs/27 E5), shared with the mobile app; this module
// keeps the web's names and its default "today" (paidAtDay, Riyadh).
export {
  TERMS_DEFAULT_CURRENCY as DEFAULT_CURRENCY,
  termStartMins as startMins,
  termsToInput as toInput,
  type TermsErrors,
  type TermsField,
  type TermsForm,
  type TermsRules,
} from '@ab/client-core';

export function formOf(terms: AssistantTermsView | null, today = paidAtDay()): TermsForm {
  return termsFormOf(terms, today);
}

/** The checked terms as one shape: `value` only when they are valid, `errors` always. */
export function termsOutcome(
  form: TermsForm,
  rules?: TermsRules,
): { value?: AssistantTermsInput; errors: TermsErrors } {
  return { errors: {}, ...termsToInput(form, rules) };
}
