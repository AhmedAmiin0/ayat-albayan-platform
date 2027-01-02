// What a finished package looks like to the parts that renew it (test-only).
import {
  chargeQuote,
  PRICE_TABLE_V1,
  quote,
  type ChargeQuote,
  type SubscriptionView,
} from '@ab/money';
import { STUDENT_ID, WEEKLY_SA } from '@/modules/finance/subscriptions/money/tests/money.fakes';
import type { RenewalFacts, RenewalRow } from '@/modules/finance/stripe/renewals/renewals.types';

export const FINISHED_ID = '5b000000-0000-4000-8000-0000000000f1';
export const GUARDIAN_ID = '5d000000-0000-4000-8000-0000000000a1';
export const PHONE = '+966550000001';
export const CHILD = 'سهيلة أحمد';

export function packageView(patch: Partial<SubscriptionView> = {}): SubscriptionView {
  return {
    id: FINISHED_ID,
    student: { id: STUDENT_ID, code: 'AB-0183', name: CHILD },
    package: '4',
    duration: 90,
    lessons_total: 4,
    price: 145,
    currency: 'SAR',
    fx_rate: null,
    fx_date: null,
    price_source: { ...WEEKLY_SA },
    starts_on: '2026-12-01',
    status: 'active',
    renews_on: null,
    notes: null,
    paid: 145,
    balance: {
      subscription_id: FINISHED_ID,
      lessons_total: 4,
      lessons_used: 4,
      remaining: 0,
      ended_at: '2026-12-28T17:00:00Z',
      projected_end_at: null,
    },
    created_at: '2026-12-01T09:00:00Z',
    ...patch,
  };
}

export function renewalFacts(patch: Partial<RenewalFacts> = {}): RenewalFacts {
  return {
    student: { id: STUDENT_ID, name: CHILD, status: 'active' },
    guardian: { id: GUARDIAN_ID, tz: 'Asia/Riyadh', phones: [PHONE, '+966550000002'] },
    finished: packageView(),
    after: [],
    own: null,
    paused: false,
    lessonOpen: false,
    optedOut: false,
    receiptWaiting: false,
    written: null,
    said: null,
    staffWrote: false,
    ...patch,
  };
}

export function renewalRow(patch: Partial<RenewalRow> = {}): RenewalRow {
  return {
    subscription_id: FINISHED_ID,
    state: 'waiting',
    why: null,
    link_id: null,
    told_why: null,
    found_at: '2026-12-28T17:05:00Z',
    changed_at: '2026-12-28T17:05:00Z',
    ...patch,
  };
}

/** The weekly package in Saudi Arabia: 145 SAR, charged as it is. */
export const SAUDI_QUOTE: ChargeQuote = WEEKLY_SA;

const oman = { country: 'OM', students: 1, discount: 0 } as const;
const quoted = quote({ table: PRICE_TABLE_V1, tier: 'weekly', duration: 90, ...oman });

/** The same package in Oman: quoted in rials, charged in riyals. */
export function omaniQuote(): ChargeQuote {
  const charged = chargeQuote({ ...quoted, fx: null });
  if (!charged) throw new Error('the rial has a peg');
  return charged;
}
