import { paymentCalls, settingsCalls } from '@ab/client-core';
import type { StudentBalanceView } from '@ab/money';
import { queryOptions, useQuery } from '@tanstack/react-query';
import { listKey, pathKey, call } from '@ab/mobile-kit';

// Money reads (docs/11 §6–7). Keys follow lib/query-keys, so invalidating ['students', id] reaches
// the balance and ['payments'] reaches every payments list.

const MINUTE = 60_000;
const balancePath = (studentId: string) => `/students/${studentId}/balance`;

/** ['students', id, 'balance']. */
export const balanceKey = (studentId: string) => pathKey(balancePath(studentId));

/**
 * GET /students/:id/balance (S6): the packages, oldest first, and what is left. Fresh for 5
 * minutes: Today asks once per student on its cards (GET /lessons/day carries no balance), not on
 * every return to the app.
 */
const balanceQuery = (studentId: string) =>
  queryOptions({
    queryKey: balanceKey(studentId),
    queryFn: () => call<StudentBalanceView>({ path: balancePath(studentId) }),
    staleTime: 5 * MINUTE,
  });

export const useStudentBalance = (studentId: string) => useQuery(balanceQuery(studentId));

/**
 * Read anew for every form that opens: an app shut right after a press starts again with the
 * balance of before that payment, and no longer knows its id.
 */
export const useBalanceToPay = (studentId: string) =>
  useQuery({ ...balanceQuery(studentId), refetchOnMount: 'always' });

const settings = settingsCalls(call);

/**
 * settings.renewal_alert_remaining (R-SUB-02); undefined until a valid /settings answer loads
 * (lines use the default).
 */
export function useRenewalThreshold(): number | undefined {
  const { data } = useQuery({
    queryKey: pathKey('/settings'),
    queryFn: () => settings.view(),
    staleTime: 60 * MINUTE,
  });
  return data?.renewal_alert_remaining;
}

/** The student's latest payments on the quick view (P1, newest first). */
const recentParams = (studentId: string) => ({ studentId, pageSize: 5 });

const payments = paymentCalls(call);

export function useRecentPayments(studentId: string) {
  const params = recentParams(studentId);
  return useQuery({
    queryKey: listKey('/payments', params),
    queryFn: () => payments.list(params),
  });
}
