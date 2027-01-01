import type { SubscriptionStatus } from '@ab/catalog';
import { routePath, type Page } from '@ab/core';
import { studentBalanceRoutes, subscriptionRoutes } from '@ab/shared';
import type {
  QuoteResponse,
  StudentBalanceView,
  SubscriptionCancel,
  SubscriptionCancelled,
  SubscriptionPricing,
  SubscriptionView,
} from '@ab/money';
import { adminTaskCalls, startDateEditCall, usedBeforeCalls } from '@ab/client-core';
import { keepPreviousData, queryOptions, type QueryClient, type QueryKey } from '@tanstack/react-query';
import { call } from '@ab/web-kit';
import { moneyKeys } from '@/features/finance/keys';
import { studentKeys } from '@/features/people/keys';
import { sortFilterParams, type FilterSearch, type SortSearch } from '@/lib/list/list-search';
import { staleAfterWrite } from '@/lib/query';

// apps/api/src/modules/subscriptions (docs/11 §6). The client never prices: the price shown and
// stored both come from the API's catalog quote.
export type { AdminTaskView, QuoteResponse, StudentBalanceView, SubscriptionView } from '@ab/money';

/** Every money write invalidates this (subscriptions, balances, payments, tasks). */
export const MONEY_KEY = moneyKeys.all;

/** The server's renewal follow-up moves students.status on a money write: refresh both. */
export async function refreshMoneyWrite(
  client: QueryClient,
  moneyKey: QueryKey = MONEY_KEY,
): Promise<void> {
  const keys = [moneyKey, studentKeys.all];
  await Promise.all(keys.map((queryKey) => staleAfterWrite(client, queryKey)));
}

export const PAGE_SIZE = 20;

interface SubscriptionsListQuery {
  status?: SubscriptionStatus | 'partial' | undefined;
  page: number;
  sort?: SortSearch;
  filters?: FilterSearch;
}

/** GET /subscriptions: one page, filtered and (R-NFR-08) sorted server-side; default newest first. */
export const subscriptionsQuery = (q: SubscriptionsListQuery) =>
  queryOptions({
    queryKey: moneyKeys.subscriptions(q),
    queryFn: () => {
      const qs = new URLSearchParams(sortFilterParams(q.sort ?? {}, q.filters));
      qs.set('page', String(q.page));
      qs.set('pageSize', String(PAGE_SIZE));
      if (q.status === 'partial') qs.set('paid', 'partial');
      else if (q.status) qs.set('status', q.status);
      return call<Page<SubscriptionView>>({ path: `${routePath(subscriptionRoutes.list)}?${qs}` });
    },
    placeholderData: keepPreviousData,
  });

/** One student's packages (every status; the picker hides the ended ones). */
export const studentSubscriptionsQuery = (studentId: string) =>
  queryOptions({
    queryKey: moneyKeys.studentSubscriptions(studentId),
    queryFn: () =>
      call<Page<SubscriptionView>>({
        path: `${routePath(subscriptionRoutes.list)}?studentId=${studentId}&pageSize=100`,
      }),
  });

export const studentBalanceQuery = (studentId: string) =>
  queryOptions({
    queryKey: moneyKeys.balance(studentId),
    queryFn: () =>
      call<StudentBalanceView>({ path: routePath(studentBalanceRoutes.get, { id: studentId }) }),
  });

const taskCalls = adminTaskCalls(call);
const usedBefore = usedBeforeCalls(call);

export const openTasksQuery = queryOptions({
  queryKey: moneyKeys.tasks(),
  queryFn: () => taskCalls.list({ open: 'true', pageSize: 50 }),
});

export interface CreateSubscriptionBody {
  studentId: string;
  pricing: SubscriptionPricing;
  startsOn: string;
  notes?: string | null;
  /** Only with a start before today, and only when > 0. */
  lessonsUsedBefore?: number;
  /** Absent means the quote's price. */
  customPrice?: number;
  /** Rule 8: the same body re-sent (a retry) carries the same id, so the API replays the first package. */
  clientRequestId?: string;
}

export const quoteSubscription = (body: Pick<CreateSubscriptionBody, 'studentId' | 'pricing'>) =>
  call<QuoteResponse>({ method: 'POST', path: routePath(subscriptionRoutes.quote), body });

export const createSubscription = (body: CreateSubscriptionBody) =>
  call<SubscriptionView>({ method: 'POST', path: routePath(subscriptionRoutes.create), body });

/** The booked lessons cancelled with it; 409 has_payments, has_lessons or already_cancelled. */
export const cancelSubscription = (id: string, body: SubscriptionCancel) =>
  call<SubscriptionCancelled>({
    method: 'POST',
    path: routePath(subscriptionRoutes.cancel, { id }),
    body,
  }).then((done) => done.cancelled_lessons);

/** Admins and assistants; 409 once a course is booked. */
export const editUsedBefore = (id: string, lessonsUsedBefore: number) =>
  usedBefore.edit({ id, lessonsUsedBefore });

/** Needs subscriptions.edit_terms; changes starts_on only. */
export const editStartDate = startDateEditCall(call);

/** GET /subscriptions/:id/lessons-used-before: the stored number, the max, a refusal. */
export const usedBeforeStateQuery = (id: string) =>
  queryOptions({
    queryKey: moneyKeys.usedBefore(id),
    queryFn: () => usedBefore.state(id),
  });

export const completeTask = taskCalls.done;
