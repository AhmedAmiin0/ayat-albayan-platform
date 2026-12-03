import type { AssistantTermsView } from '@ab/money';
import { t } from '@ab/mobile-kit';
import { commissionNote, myCommissionText, salaryFrom } from '@/sales-money/lib/money-text';

const p = t.assistantPortal.earnings;

type Terms = AssistantTermsView | null;

const salaryOf = (terms: Terms) => terms?.salary ?? null;
const commissionOf = (terms: Terms) => terms?.commission ?? null;

const salaryLine = (terms: Terms) => {
  const salary = salaryOf(terms);
  return salary ? `${p.salary}: ${salaryFrom(salary)}` : null;
};

const commissionLines = (terms: Terms) => {
  const commission = commissionOf(terms);
  if (!commission) return { text: null, note: null };
  return {
    text: `${p.commission}: ${myCommissionText(commission)}`,
    note: commissionNote(commission.starts_on, terms?.renewal_share_percent),
  };
};

/** The card's lines; null hides a line. */
export function termsLines(terms: Terms) {
  const salary = salaryLine(terms);
  const commission = commissionLines(terms);
  return {
    none: !salary && !commission.text,
    salary,
    commission: commission.text,
    commissionNote: commission.note,
    noCommission: Boolean(salary) && !commission.text,
  };
}
