import type { PaymentKind, PaymentMethod } from '@ab/catalog';
import type { ListSort } from '@ab/core';
import type { PAYMENT_SORT_KEYS } from '@ab/money';
import type { SortSpec } from '@/common/db/list-sort';
import type { PageQuery } from '@/common/http/http';

export type PaymentSortKey = (typeof PAYMENT_SORT_KEYS)[number];

export type PaymentFilter = PageQuery &
  ListSort<PaymentSortKey> & {
    subscriptionId?: string;
    studentId?: string;
    /** ISO instants, half-open [from, to). */
    from?: string;
    to?: string;
    method?: PaymentMethod;
    kind?: PaymentKind;
  };

/** Sort keys → payments columns (R-NFR-08); the default is newest paid first. */
export const PAYMENT_SORT: SortSpec<PaymentSortKey> = {
  columns: {
    paid_at: { column: 'paid_at' },
    amount: { column: 'amount' },
    method: { column: 'method' },
  },
  fallback: [{ column: 'paid_at', ascending: false }],
};

interface Filterable<Q> {
  eq: (c: string, v: string) => Q;
  gte: (c: string, v: string) => Q;
  lt: (c: string, v: string) => Q;
}

/**
 * The list filters, shared by the page and its totals (embedded package for the student filter).
 */
export function filtered<Q extends Filterable<Q>>(q: Q, f: PaymentFilter): Q {
  const steps: [string | undefined, (out: Q, value: string) => Q][] = [
    [f.subscriptionId, (out, v) => out.eq('subscription_id', v)],
    [f.studentId, (out, v) => out.eq('subscription.student_id', v)],
    [f.from, (out, v) => out.gte('paid_at', v)],
    [f.to, (out, v) => out.lt('paid_at', v)],
    [f.method, (out, v) => out.eq('method', v)],
    [f.kind, (out, v) => out.eq('kind', v)],
  ];
  return steps.reduce((out, [value, apply]) => (value ? apply(out, value) : out), q);
}
