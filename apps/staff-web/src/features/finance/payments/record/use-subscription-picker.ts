import { countsForMoney, dueOf } from '@ab/money';
import type { StudentLabel } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import {
  isCurrent,
  studentSubscriptionsQuery,
  type SubscriptionView,
  whyOld,
} from '@/features/finance/subscriptions';

interface Picking {
  student: StudentLabel | null;
  picked: SubscriptionView | null;
  onPick: (sub: SubscriptionView | null) => void;
  onStudent: (student: StudentLabel | null) => void;
}

const openOf = (list: readonly SubscriptionView[]) =>
  list.filter((s) => s.status !== 'expired' && countsForMoney(s));
const firstOf = (open: readonly SubscriptionView[]) =>
  open.find((s) => dueOf(s, s.paid) > 0) ?? open[0];

function useStudentPackages(student: StudentLabel | null) {
  const list = useQuery({
    ...studentSubscriptionsQuery(student?.id ?? ''),
    enabled: student !== null,
  });
  const open = openOf(list.data?.items ?? []);
  const readAgain = () => void list.refetch();
  return { open, current: isCurrent(list), problem: whyOld(list), readAgain };
}

/** The student's packages; the one that still owes is picked, from sums read now only. */
export function useSubscriptionPicker({ student, picked, onPick, onStudent }: Picking) {
  const { open, current, problem, readAgain } = useStudentPackages(student);
  const first = current && !picked ? firstOf(open) : undefined;
  useEffect(() => {
    if (first) onPick(first);
  }, [first, onPick]);
  const changeStudent = () => {
    onStudent(null);
    onPick(null);
  };
  return { open, current, problem, readAgain, changeStudent, none: current && open.length === 0 };
}
