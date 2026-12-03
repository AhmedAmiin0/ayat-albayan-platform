import {
  mySalesCalls,
  salesAssignCalls,
  salesPaymentCalls,
  salesPortalCalls,
} from '@ab/client-core';
import type { SalesSubscriptionKind } from '@ab/shared';
import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import { call } from '@ab/web-kit';
import { myMoneyKeys, salesKeys, salesSubscriptionKeys } from '@/features/sales/keys';
import type { MyCommissionsKey } from '@/features/sales/keys';

const salesPortal = salesPortalCalls(call);
const salesAssign = salesAssignCalls(call);
const salesPayments = salesPaymentCalls(call);

/** GET /sales/subscriptions?kind= — my pending or my confirmed subscriptions, one list per kind. */
export const salesSubscriptionsQuery = (kind: SalesSubscriptionKind) =>
  queryOptions({
    queryKey: salesSubscriptionKeys.list(kind),
    queryFn: () => salesPortal.subscriptions(kind),
  });

const mine = mySalesCalls(call);

// The assistant's own pages (R-ASST-06). The API answers only for the caller: students they
// brought, payments they recorded, their commission and statements. Amounts stay per currency.

/** GET /sales/me/students — the students I brought, newest first; no price, only «paid or not». */
export const myStudentsQuery = queryOptions({
  queryKey: myMoneyKeys.students(),
  queryFn: () => mine.students(),
});

/** GET /sales/me/earnings — my terms, this month so far, commissions earned and my statements. */
export const myEarningsQuery = queryOptions({
  queryKey: myMoneyKeys.earnings(),
  queryFn: () => mine.earnings(),
});

/** Both wallet queries sit under this key, so one invalidation refreshes the page. */
export const MY_MONEY_KEY = myMoneyKeys.all;
export const MY_COMMISSIONS_PAGE_SIZE = 20;

const monthQuery = (month: string) => (month === '' ? {} : { month });
/** The month sits last in the key; another month's rows must never stand in for this one's. */
const sameMonth = (key: readonly unknown[] | undefined, month: string) => key?.at(-1) === month;

/**
 * GET /sales/me/commissions — one page of my commissions, newest first, of one month or of all
 * (`''`); the previous page of the same month stays while the next loads.
 */
export const myCommissionsQuery = ({ page, month }: MyCommissionsKey) =>
  queryOptions({
    queryKey: myMoneyKeys.commissions({ page, month }),
    queryFn: () =>
      mine.commissions({ page, pageSize: MY_COMMISSIONS_PAGE_SIZE, ...monthQuery(month) }),
    placeholderData: (previous, query) =>
      sameMonth(query?.queryKey, month) ? keepPreviousData(previous) : undefined,
  });

/** GET /sales/me/payments — only the payments I recorded. */
export const myPaymentsQuery = queryOptions({
  queryKey: myMoneyKeys.payments(),
  queryFn: () => mine.payments(),
});

/** PATCH /sales/payments/:id/amount (subscriptions.edit_terms): a payment, never card. */
export const updateMyPaymentAmount = (id: string, amount: number) =>
  salesPayments.editAmount({ paymentId: id, amount });

/** GET /sales/people (admin):the salespeople with their open-lead counts. */
export const salesPeopleQuery = queryOptions({
  queryKey: salesKeys.people(),
  queryFn: () => salesAssign.people(),
});

/** POST /leads/:id/assign (admin): hand a lead to a salesperson, or null to take it back. */
export const assignLead = salesAssign.assign;

/** POST /leads/assign-unassigned (admin): spread every ownerless lead over the salespeople. */
export const assignUnassigned = () => salesAssign.assignUnassigned();
