import type { SalesHistoryEntry } from '@ab/shared';
import { currentPackage } from '@ab/money';
import { useQuery } from '@tanstack/react-query';
import { t } from '@ab/web-kit';
import { subscriptionHistoryQuery } from '@/features/sales/sales/academy-api';
import type { SubscriptionHistoryProps } from './SubscriptionHistory.types';

/** The student's current package (newest active, else newest not cancelled): the editable one. */
const currentOf = (oldestFirst: readonly SalesHistoryEntry[]): string | null =>
  currentPackage([...oldestFirst].reverse())?.id ?? null;

export function useSubscriptionHistory({ id, name }: SubscriptionHistoryProps) {
  const history = useQuery(subscriptionHistoryQuery(id));
  const student = name ?? history.data?.student.name;
  return {
    history,
    title: student ? t.sales.history.title.replace('{name}', student) : t.sales.history.open,
    editableId: history.data ? currentOf(history.data.subscriptions) : null,
  };
}
