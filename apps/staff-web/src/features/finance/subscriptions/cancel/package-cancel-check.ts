import { salesPackageCancelCalls, salesPackageCancelKey } from '@ab/client-core';
import type { SubscriptionCancel } from '@ab/money';
import { queryOptions, useQuery } from '@tanstack/react-query';
import { apiFetch, apiSend } from '@ab/web-kit';

const packageCancel = salesPackageCancelCalls({ apiFetch, apiSend });

/** GET: whether the cancel may run (block null) and how many booked lessons it takes along. */
export const packageCancelCheckQuery = (subscriptionId: string) =>
  queryOptions({
    queryKey: salesPackageCancelKey(subscriptionId),
    queryFn: () => packageCancel.check(subscriptionId),
    retry: false,
  });

/** POST: the package is cancelled; the answer's count of booked lessons that went with it. */
export const cancelPackageWithLessons = (subscriptionId: string, body: SubscriptionCancel) =>
  packageCancel.cancel({ subscriptionId, body }).then((done) => done.cancelledLessons);

/** What the confirmation shows: the booked count (null until the check answers) and its state. */
export function usePackageCancelCheck(subscriptionId: string) {
  const check = useQuery(packageCancelCheckQuery(subscriptionId));
  return {
    booked: check.data?.lessons ?? null,
    // A check that failed to refresh still holds its old answer, which clears nothing.
    allowed: !check.isError && check.data?.block === null,
    loading: check.isLoading,
    refetch: check.refetch,
  };
}
