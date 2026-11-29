import { salesPackageCancelCalls, salesPackageCancelKey } from '@ab/client-core';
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
export const cancelPackageWithLessons = (subscriptionId: string, body: { reason?: string }) =>
  packageCancel.cancel({ subscriptionId, body }).then((done) => done.cancelledLessons);

/** The booked lessons the cancel will take along; 0 until the check answers (or when it fails). */
export function useBookedLessons(subscriptionId: string): number {
  return useQuery(packageCancelCheckQuery(subscriptionId)).data?.lessons ?? 0;
}
