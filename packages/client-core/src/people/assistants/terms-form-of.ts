import type { AssistantTermsView } from '@ab/money';
import type { TermsForm } from './terms-form.types';

/** Teacher money and the owner's tracker are in EGP: the default for a new term. */
export const TERMS_DEFAULT_CURRENCY = 'EGP';

type SalaryForm = Pick<TermsForm, 'salaryAmount' | 'salaryCurrency' | 'salaryStartsOn'>;
type CommissionForm = Pick<TermsForm, 'commType' | 'commValue' | 'commCurrency' | 'commStartsOn'>;

const salaryForm = (salary: AssistantTermsView['salary'], today: string): SalaryForm =>
  salary
    ? {
        salaryAmount: String(salary.amount),
        salaryCurrency: salary.currency,
        salaryStartsOn: salary.starts_on,
      }
    : { salaryAmount: '', salaryCurrency: TERMS_DEFAULT_CURRENCY, salaryStartsOn: today };

const NO_COMMISSION = {
  commType: '',
  commValue: '',
  commCurrency: TERMS_DEFAULT_CURRENCY,
} as const;

function commissionForm(
  commission: AssistantTermsView['commission'],
  today: string,
): CommissionForm {
  if (!commission) return { ...NO_COMMISSION, commStartsOn: today };
  return {
    commType: commission.type,
    commValue: String(commission.value),
    commCurrency: commission.currency ?? TERMS_DEFAULT_CURRENCY,
    commStartsOn: commission.starts_on,
  };
}

/** The saved terms (null = none yet) → the editor's state; a part not set yet starts on `today`. */
export function termsFormOf(terms: AssistantTermsView | null, today: string): TermsForm {
  const { salary, commission } = terms ?? { salary: null, commission: null };
  return { ...salaryForm(salary, today), ...commissionForm(commission, today) };
}
