import {
  assistantTermsSchema,
  earliestTermStart,
  termStartError,
  type AssistantTermsInput,
} from '@ab/money';
import type { TermsErrors, TermsField, TermsForm, TermsRules } from './terms-form.types';

// The assistant terms editor of both apps (docs/27 E5): the same state, the shared schema and the
// start-day rule. Each app passes its own "today" (YYYY-MM-DD, Riyadh); the app modules keep their
// old default.

const num = (s: string) => (s.trim() === '' ? Number.NaN : Number(s.trim()));

// The schema's path → the form field it belongs to.
const FIELD_OF: Record<string, TermsField> = {
  'salary.amount': 'salaryAmount',
  'salary.currency': 'salaryCurrency',
  'salary.startsOn': 'salaryStartsOn',
  'commission.value': 'commValue',
  'commission.currency': 'commCurrency',
  'commission.startsOn': 'commStartsOn',
};

/**
 * The earliest start day each part accepts now: its saved day, or today for a part that is not set
 * yet.
 */
export const termStartMins = ({
  current,
  today,
}: TermsRules): { salary: string; commission: string } => ({
  salary: earliestTermStart(current?.salary?.starts_on, today),
  commission: earliestTermStart(current?.commission?.starts_on, today),
});

const isDay = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);

function salaryStartErrors(f: TermsForm, { current, today }: TermsRules): TermsErrors {
  const checked = f.salaryAmount.trim() !== '' && isDay(f.salaryStartsOn);
  const error = checked
    ? termStartError(f.salaryStartsOn, current?.salary?.starts_on, today)
    : null;
  return error ? { salaryStartsOn: `salary_${error}` } : {};
}

function commissionStartErrors(f: TermsForm, { current, today }: TermsRules): TermsErrors {
  const checked = f.commType !== '' && isDay(f.commStartsOn);
  const starts = current?.commission?.starts_on;
  const error = checked ? termStartError(f.commStartsOn, starts, today) : null;
  return error ? { commStartsOn: `commission_${error}` } : {};
}

/**
 * Nothing is retroactive (termStartError, as the API's RPC): keys of t.assistants.error, per start
 * field.
 */
function startErrors(f: TermsForm, rules: TermsRules): TermsErrors {
  return { ...salaryStartErrors(f, rules), ...commissionStartErrors(f, rules) };
}

/**
 * Form → the PUT body. An empty salary amount or no commission type clears that part. Validation is
 * the shared schema (percent ≤ 100 and no currency, fixed needs one, two decimals) and, with
 * `rules`, the start-day rule (a new part not in the past, a saved day never earlier), so the API
 * agrees.
 */
export function termsToInput(
  f: TermsForm,
  rules?: TermsRules,
): { value: AssistantTermsInput } | { errors: TermsErrors } {
  const parsed = assistantTermsSchema.safeParse({
    salary: salaryOf(f),
    commission: commissionOf(f),
  });
  const errors: TermsErrors = rules ? startErrors(f, rules) : {};
  if (parsed.success && Object.keys(errors).length === 0) return { value: parsed.data };
  if (!parsed.success) addIssues(errors, parsed.error.issues);
  return { errors };
}

const salaryOf = (f: TermsForm) =>
  f.salaryAmount.trim() === ''
    ? null
    : { amount: num(f.salaryAmount), currency: f.salaryCurrency, startsOn: f.salaryStartsOn };

const commissionOf = (f: TermsForm) =>
  f.commType === ''
    ? null
    : {
        type: f.commType,
        value: num(f.commValue),
        currency: f.commType === 'fixed' ? f.commCurrency : null,
        startsOn: f.commStartsOn,
      };

/** Each schema issue under its field; a start-day error already there wins. */
function addIssues(
  errors: TermsErrors,
  issues: readonly { path: PropertyKey[]; message: string }[],
) {
  for (const issue of issues) {
    const field = FIELD_OF[issue.path.join('.')];
    if (field && !errors[field]) errors[field] = issue.message;
  }
}
