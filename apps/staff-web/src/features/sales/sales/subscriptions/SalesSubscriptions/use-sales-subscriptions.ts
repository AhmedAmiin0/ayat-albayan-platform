import { useQuery } from '@tanstack/react-query';
import { t } from '@ab/web-kit';
import type { SalesSubscriptionKind } from '@ab/shared';
import { salesSubscriptionsQuery } from '@/features/sales/sales/api';
import { historyColumn } from '@/features/sales/sales/subscriptions/history-column';
import { salesSubscriptionColumns } from '@/features/sales/sales/subscriptions/sales-subscription-columns';
import type { SalesSubscriptionsProps } from './SalesSubscriptions.types';

export const SUBSCRIPTION_TABS_ID = 'sales-subscriptions';

const kinds = (): { value: SalesSubscriptionKind; label: string }[] => [
  { value: 'pending', label: t.sales.subscriptions.pending },
  { value: 'confirmed', label: t.sales.subscriptions.confirmed },
];

type OpenHistory = ((id: string | null) => void) | undefined;

const columnsFor = (open: OpenHistory) =>
  open ? [...salesSubscriptionColumns, historyColumn((id) => open(id))] : salesSubscriptionColumns;

const emptyTextOf = (kind: SalesSubscriptionKind): string =>
  kind === 'pending' ? t.sales.subscriptions.emptyPending : t.sales.subscriptions.emptyConfirmed;

/** Only the selected kind is fetched; the history column and drawer exist on the confirmed list only. */
export function useSalesSubscriptions({ kind, history, onHistory }: SalesSubscriptionsProps) {
  const list = useQuery(salesSubscriptionsQuery(kind));
  const openHistory = kind === 'confirmed' ? onHistory : undefined;
  return {
    list,
    kinds: kinds(),
    columns: columnsFor(openHistory),
    emptyText: emptyTextOf(kind),
    openHistory: openHistory && history ? history : null,
    historyName: list.data?.find((s) => s.id === history)?.student.name,
    closeHistory: () => openHistory?.(null),
  };
}
