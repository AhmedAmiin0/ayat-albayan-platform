import {
  currentServerNow,
  termsFormOf,
  termsToInput,
  TERMS_DEFAULT_CURRENCY,
  type TermsErrors,
  type TermsForm,
  type TermsRules,
} from '@ab/client-core';
import { CURRENCY_ISOS, type AssistantTermsInput, type AssistantTermsView } from '@ab/money';
import { addCalendarDays, RIYADH_TZ, shiftCalendarMonths } from '@ab/time';
import { localDate } from '@/core/lib/time/local-date';

// The web's terms-form.ts on the phone: state, schema and start-day rule live in @ab/client-core
// (docs/27 E5); this module keeps the phone's names, its default "today" and phone-only helpers.
export {
  TERMS_DEFAULT_CURRENCY as DEFAULT_CURRENCY,
  termStartMins as startMins,
  termsToInput as toInput,
  type TermsErrors,
  type TermsField,
  type TermsForm,
  type TermsRules,
} from '@ab/client-core';

/** The academy pays in EGP; the site currencies follow (web CurrencySelect). */
export const TERM_CURRENCIES: readonly string[] = [
  ...new Set([TERMS_DEFAULT_CURRENCY, ...CURRENCY_ISOS]),
];

/** Today in Riyadh, YYYY-MM-DD (the web's paidAtDay). */
// academy day (docs/34 b): terms start on an academy day.
export const todayDay = (now: Date = currentServerNow()): string => localDate(now, RIYADH_TZ);

export function formOf(terms: AssistantTermsView | null, today = todayDay()): TermsForm {
  return termsFormOf(terms, today);
}

/** The checked terms as one shape: `value` only when they are valid, `errors` always. */
export function termsOutcome(
  form: TermsForm,
  rules?: TermsRules,
): { value?: AssistantTermsInput; errors: TermsErrors } {
  return { errors: {}, ...termsToInput(form, rules) };
}

/** Months clamp to the last day: `2026-01-31` + 1 month → `2026-02-28`. */
export function shiftDay(day: string, step: { days?: number; months?: number }): string {
  return addCalendarDays(shiftCalendarMonths(day, step.months ?? 0), step.days ?? 0);
}
