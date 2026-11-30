import type { Tables, TablesInsert } from '@ab/db';
import type { AssistantTermsInput, AssistantTermsView } from '@ab/money';

export type TermsRow = Tables<'assistant_terms'>;

/** No row yet means both parts null; renewalShare is 0 while the renewal commission is off. */
export function toTermsView(
  assistantId: string,
  row: TermsRow | null,
  renewalShare: number,
): AssistantTermsView {
  if (!row)
    return {
      assistant_id: assistantId,
      commission: null,
      salary: null,
      renewal_share_percent: renewalShare,
    };
  const {
    commission_type: type,
    commission_starts_on: since,
    salary_currency: currency,
    salary_starts_on: from,
  } = row;
  return {
    assistant_id: assistantId,
    commission:
      type && since
        ? {
            type,
            value: Number(row.commission_value),
            currency: row.commission_currency,
            starts_on: since,
          }
        : null,
    salary:
      currency && from ? { amount: Number(row.salary_amount), currency, starts_on: from } : null,
    renewal_share_percent: renewalShare,
  };
}

/** The columns of a PUT: both parts are replaced, a null part clears its columns. */
export function termsColumns(
  assistantId: string,
  input: AssistantTermsInput,
  actorId: string,
): TablesInsert<'assistant_terms'> {
  return {
    assistant_id: assistantId,
    ...commissionColumns(input.commission),
    ...salaryColumns(input.salary),
    updated_by: actorId,
  };
}

type CommissionTerms = NonNullable<AssistantTermsInput['commission']>;

const NO_COMMISSION = {
  commission_type: null,
  commission_value: null,
  commission_currency: null,
  commission_starts_on: null,
};

const NO_SALARY = { salary_amount: null, salary_currency: null, salary_starts_on: null };

const fixedCurrency = (c: CommissionTerms): string | null =>
  c.type === 'fixed' ? (c.currency ?? null) : null;

function commissionColumns(c: AssistantTermsInput['commission']) {
  if (c === null) return NO_COMMISSION;
  return {
    commission_type: c.type,
    commission_value: c.value,
    commission_currency: fixedCurrency(c),
    commission_starts_on: c.startsOn,
  };
}

function salaryColumns(s: AssistantTermsInput['salary']) {
  if (s === null) return NO_SALARY;
  return { salary_amount: s.amount, salary_currency: s.currency, salary_starts_on: s.startsOn };
}
