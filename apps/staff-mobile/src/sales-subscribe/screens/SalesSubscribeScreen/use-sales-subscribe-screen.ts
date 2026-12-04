import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { backWithin } from '@/core/nav/back-within';
import { inTree, useTreeBase } from '@/core/nav/tree-base';
import { useSalesCourse } from '@/sales-course';
import { useSalesFamily } from '@/core/lib/money/sales-family';
import { childOf, isRenewing } from './subscribe-screen.helpers';

/** A zone in the link is ignored (academy day rules); `renew` '1' opens the last package. */
type ParamKey = 'phone' | 'studentId' | 'renew';

type Params = Partial<Record<ParamKey, string>>;

export function useSalesSubscribeScreen() {
  const params = useLocalSearchParams<Params>();
  const phone = params.phone ?? '';
  const family = useSalesFamily(phone);
  const students = family.data?.students ?? [];
  const base = useTreeBase();
  const renew = params.renew === '1';
  const [picked, setPicked] = useState<string>();
  const studentId = childOf(students, { picked, route: params.studentId });
  const child = students.find((s) => s.id === studentId);
  // Lesson days are offered for a child listed through sales.renew_any too.
  const bookable = useSalesCourse(studentId).data?.blocked === null;
  const wizard = inTree(base, { pathname: '/inbox/sales-course', params: { studentId } });
  return {
    phone,
    family,
    students,
    renew,
    studentId,
    setPicked,
    renewing: isRenewing(renew, child),
    back: () => backWithin(inTree(base, '/inbox')),
    courseDays: bookable ? () => router.push(wizard) : undefined,
  };
}
