import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import {
  isCurrent,
  studentSubscriptionsQuery,
  type SubscriptionView,
} from '@/features/finance/subscriptions';

type Picked = SubscriptionView | null;

/**
 * The package as the server has it once it was asked again (`asked`): what an earlier payment left
 * can not be told from the sums that the window was opened on.
 */
function usePackageNow(picked: Picked, asked: boolean): SubscriptionView | undefined {
  const studentId = picked?.student.id ?? '';
  const list = useQuery({ ...studentSubscriptionsQuery(studentId), enabled: asked });
  const read = [list].filter((read) => asked && isCurrent(read)).flatMap(({ data }) => data ?? []);
  return read.flatMap(({ items }) => items).find(({ id }) => id === picked?.id);
}

/** The package that the payment window is on, and its sums of now after an earlier payment. */
export function usePickedPackage(first: SubscriptionView | undefined) {
  const [picked, pick] = useState<Picked>(first ?? null);
  const [paid, setPaid] = useState(false);
  const now = usePackageNow(picked, paid);
  return {
    sub: now ?? picked,
    now,
    pick,
    /** An earlier payment turned up: `left` stands until the packages are read after it. */
    paidEarlier: (left: SubscriptionView) => {
      setPaid(true);
      pick(left);
    },
  };
}
