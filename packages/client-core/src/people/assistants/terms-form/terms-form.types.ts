import type { AssistantCommissionType, AssistantTermsView } from '@ab/money';

/** The terms editor's state: every field a string, so half-typed input never throws. */
export interface TermsForm {
  salaryAmount: string;
  salaryCurrency: string;
  salaryStartsOn: string;
  commType: '' | AssistantCommissionType;
  commValue: string;
  commCurrency: string;
  commStartsOn: string;
}

export type TermsField = keyof TermsForm;
/** Error keys of t.assistants.error, per field. */
export type TermsErrors = Partial<Record<TermsField, string>>;

/**
 * What the start days are checked against: the saved terms (null = none yet) and today (YYYY-MM-DD,
 * Riyadh).
 */
export interface TermsRules {
  current: AssistantTermsView | null;
  today: string;
}
