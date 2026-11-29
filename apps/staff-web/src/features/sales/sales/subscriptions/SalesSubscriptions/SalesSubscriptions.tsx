import { useQuery } from '@tanstack/react-query';

import { DataTable } from '@/components/data-table/DataTable';
import { Button, Cartouche, FormAlert, PageHead, Tabs, ListSkeleton, t } from '@ab/web-kit';
import type { SalesSubscriptionKind } from '@ab/shared';
import { salesSubscriptionsQuery } from '@/features/sales/sales/api';
import { historyColumn } from '@/features/sales/sales/subscriptions/history-column';
import { salesSubscriptionColumns } from '@/features/sales/sales/subscriptions/sales-subscription-columns';
import { SubscriptionHistory } from '@/features/sales/sales/subscriptions/SubscriptionHistory';

const KINDS = (): { value: SalesSubscriptionKind; label: string }[] => [
  { value: 'pending', label: t.sales.subscriptions.pending },
  { value: 'confirmed', label: t.sales.subscriptions.confirmed },
];

export interface SalesSubscriptionsProps {
  /** The open list, from the route (`?kind=confirmed`; pending is the default). */
  kind: SalesSubscriptionKind;
  onKind: (kind: SalesSubscriptionKind) => void;
  /** Confirmed only: the subscription whose history is open (`?history=`). */
  history?: string | undefined;
  onHistory?: (id: string | null) => void;
}

const columnsFor = (onHistory: ((id: string | null) => void) | undefined) =>
  onHistory
    ? [...salesSubscriptionColumns, historyColumn((id) => onHistory(id))]
    : salesSubscriptionColumns;

/** Two lists never mixed, only the selected kind fetched; no price or payment (docs/16). */
export function SalesSubscriptions({ kind, onKind, history, onHistory }: SalesSubscriptionsProps) {
  const list = useQuery(salesSubscriptionsQuery(kind));
  const openHistory = kind === 'confirmed' ? onHistory : undefined;
  const columns = columnsFor(openHistory);
  return (
    <>
      <PageHead>
        <Cartouche>{t.sales.nav.subscriptions}</Cartouche>
      </PageHead>
      <Tabs label={t.sales.subscriptions.kinds} tabs={KINDS()} value={kind} onChange={onKind} />
      <div role="tabpanel" aria-label={t.sales.subscriptions[kind]}>
        {openHistory && history && (
          <SubscriptionHistory key={history} id={history} onClose={() => openHistory(null)} />
        )}
        {list.isPending && <ListSkeleton />}
        {list.isError && (
          <FormAlert>
            {t.sales.loadFailed}{' '}
            <Button type="button" variant="secondary" size="sm" onClick={() => void list.refetch()}>
              {t.sales.retry}
            </Button>
          </FormAlert>
        )}
        {list.data && (
          <DataTable
            // A new kind starts with no sort or filter.
            key={kind}
            stacked
            clientSort
            clientFilter
            columns={columns}
            data={list.data}
            getRowId={(s) => s.id}
            emptyText={
              kind === 'pending'
                ? t.sales.subscriptions.emptyPending
                : t.sales.subscriptions.emptyConfirmed
            }
          />
        )}
      </div>
    </>
  );
}
