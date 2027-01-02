// Finished packages and the services the list of the package renewal reads them with (test-only).
import type { ChargeQuote, SubscriptionView } from '@ab/money';
import type { RenewalProblem } from '@ab/shared';
import { chargeQuote, PRICE_TABLE_V1, quote } from '@ab/money';
import { vi } from 'vitest';
import type { RenewalFacts } from '@/modules/finance/stripe/renewals/renewals.types';

const uuid = (kind: string, n: number) =>
  `${kind}000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
export const packageId = (n: number) => uuid('5b', n);
export const endedOn = (day: number) => `2026-12-${String(day).padStart(2, '0')}T17:00:00Z`;

const weekly = {
  table: PRICE_TABLE_V1,
  tier: 'weekly',
  duration: 90,
  students: 1,
  discount: 0,
} as const;
export const SAUDI: ChargeQuote = { ...quote({ ...weekly, country: 'SA' }), fx: null };

/** Quoted in Omani rials and charged in riyals, as the payment link of a family in Oman. */
export function omani(): ChargeQuote {
  const charged = chargeQuote({ ...quote({ ...weekly, country: 'OM' }), fx: null });
  if (!charged) throw new Error('the rial has a peg');
  return charged;
}

/** A finished package of child n, sold at this quote. */
export function soldAt(n: number, at: ChargeQuote = SAUDI): SubscriptionView {
  const student = { id: uuid('5a', n), code: `AB-90${n}`, name: `طالبة تجريبية ${n}` };
  const used = { lessons_total: 4, lessons_used: 4, remaining: 0, projected_end_at: null };
  return {
    ...{ id: packageId(n), student, package: '4', duration: 90, lessons_total: 4 },
    ...{ price: at.afterDiscount, currency: at.currency, fx_rate: null, fx_date: null },
    ...{ price_source: { ...at }, starts_on: '2026-11-20', status: 'active', renews_on: null },
    ...{ notes: null, paid: at.afterDiscount, created_at: '2026-11-20T09:00:00Z' },
    balance: { subscription_id: packageId(n), ended_at: endedOn(n), ...used },
  };
}

export function factsOf(finished: SubscriptionView): RenewalFacts {
  const { id, name } = finished.student;
  return {
    student: { id, name, status: 'active' },
    guardian: { id: 'g1', tz: 'Asia/Riyadh', phones: ['+966500000000'] },
    ...{ finished, after: [], own: null, paused: false, lessonOpen: false, optedOut: false },
    ...{ receiptWaiting: false, written: null, staffWrote: false },
  };
}

/** The services of the other folders, each answering «ready, and nothing finished». */
export const previewServices = () => ({
  facts: { of: vi.fn(async () => new Map<string, RenewalFacts>()) },
  templates: { ready: vi.fn(async (): Promise<RenewalProblem[]> => []) },
  quotes: { of: vi.fn(async (): Promise<ChargeQuote | null> => SAUDI) },
  texts: {
    link: vi.fn((facts: RenewalFacts, _quote: ChargeQuote, url: string) => ({
      params: {},
      body: `انتهت باقة ${facts.student.name}: ${url}`,
    })),
  },
});
