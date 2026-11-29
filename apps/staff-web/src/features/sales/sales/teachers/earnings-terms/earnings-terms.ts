import type { AssistantTermsView } from '@ab/money';
import { formatDate } from '@/features/sales/leads';
import { moneyText } from '@/features/finance/subscriptions';
import { t } from '@ab/web-kit';
import type { EarningsTermsLines } from './earnings-terms.types';

type Commission = NonNullable<AssistantTermsView['commission']>;

const p = t.assistantPortal.earnings;

const commissionValue = (c: Commission): string =>
  c.type === 'percent'
    ? p.commissionPercent.replace('{value}', String(c.value))
    : p.commissionFixed.replace('{amount}', moneyText(c.value, c.currency ?? ''));

/** The note names the renewal share, or says renewal commission is off when it is 0. */
const commissionNote = (c: Commission, share: number): string =>
  (share ? p.commissionNote : p.commissionNoteRenewalOff)
    .replace('{n}', String(share))
    .replace('{date}', formatDate(c.starts_on));

const salaryText = (s: NonNullable<AssistantTermsView['salary']>): string =>
  p.salaryFrom
    .replace('{amount}', moneyText(s.amount, s.currency))
    .replace('{date}', formatDate(s.starts_on));

const NO_TERMS = { salary: null, commission: null, renewal_share_percent: 0 } as const;

/** The read-only lines of an assistant's salary and commission terms. */
export function earningsTermsLines(terms: AssistantTermsView | null): EarningsTermsLines {
  const { salary, commission, renewal_share_percent: share } = terms ?? NO_TERMS;
  return {
    salary: salary && salaryText(salary),
    commission: commission && {
      text: commissionValue(commission),
      note: commissionNote(commission, share),
    },
  };
}
