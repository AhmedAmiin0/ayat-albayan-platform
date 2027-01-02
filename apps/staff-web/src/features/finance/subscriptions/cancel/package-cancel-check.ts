import { salesPackageCancelCalls, salesPackageCancelKey } from '@ab/client-core';
import type { SubscriptionCancel } from '@ab/money';
import { queryOptions, useQuery } from '@tanstack/react-query';
import { call } from '@ab/web-kit';

const packageCancel = salesPackageCancelCalls(call);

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

const UNCHECKED = { lessons: null, block: null, shared: null };

/** What the confirmation shows: the booked count (null until the check answers) and its state. */
export function usePackageCancelCheck(subscriptionId: string) {
  const check = useQuery(packageCancelCheckQuery(subscriptionId));
  const found = check.data ?? UNCHECKED;
  return {
    booked: found.lessons,
    isShared: found.block === 'course_unattributed',
    shared: found.shared ?? null,
    // A check that failed to refresh still holds its old answer, which clears nothing.
    allowed: !check.isError && check.data?.block === null,
    loading: check.isLoading,
    refetch: check.refetch,
  };
}
