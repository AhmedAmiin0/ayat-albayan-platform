import { courseActionsKey } from '@ab/client-core';
import { useQueryClient } from '@tanstack/react-query';
import { cancelPackageWithLessons } from '@/features/finance/subscriptions';

// The assistant may cancel any student's package with subscriptions.stop.

/** POST: the 409s are said by the dialog; answers the booked lessons cancelled with it. */
export const cancelAnyPackage = cancelPackageWithLessons;

export function useRefreshAfterPackageCancel(studentId: string): () => Promise<void> {
  const client = useQueryClient();
  return async () => {
    const keys = [courseActionsKey(studentId), ['students'], ['money'], ['lessons'], ['sales']];
    await Promise.all(keys.map((queryKey) => client.invalidateQueries({ queryKey })));
  };
}
