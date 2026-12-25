import { salesSubscribeCalls } from '@ab/client-core';
import { skipToken, useQuery } from '@tanstack/react-query';
import { call } from '@ab/mobile-kit';
import { salesKeys } from '@/core/lib/keys';

const subscribe = salesSubscribeCalls(call);

/** The active teachers who may teach this student (R-OPEN), names only; '' asks nothing. */
export function useSalesTeachers(studentId: string) {
  return useQuery({
    queryKey: salesKeys.teachers(studentId),
    queryFn: studentId === '' ? skipToken : () => subscribe.teachers({ studentId }),
  });
}
