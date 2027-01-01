import { salesPackageCancelKey } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { useSharedCourse } from '@/core/lib/course-shared';
import { packageCancelCheck } from '@/payments/lib/cancel-api';
import { lessonsLine } from './cancel-body';

/** What the confirmation says before it is pressed: a shared course blocks it. */
export function useCancelCheck(subscriptionId: string, enabled: boolean) {
  // Same key as the student file's check: one read serves both; a failed one only drops the line.
  const check = useQuery({
    queryKey: salesPackageCancelKey(subscriptionId),
    queryFn: () => packageCancelCheck(subscriptionId),
    enabled,
    retry: false,
  });
  const { blockText } = useSharedCourse();
  const { block, lessons: booked, shared } = check.data ?? {};
  const isShared = block === 'course_unattributed';
  return {
    booked,
    line: isShared ? blockText(shared) : lessonsLine(booked),
    isHeld: check.isLoading || isShared,
    // A check that failed to refresh still holds its old answer, which clears nothing.
    isFree: !check.isError && block === null,
    refetch: check.refetch,
  };
}
