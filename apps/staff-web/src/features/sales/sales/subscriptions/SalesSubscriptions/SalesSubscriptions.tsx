import { DataTable } from '@/components/data-table/DataTable';
import { Cartouche, PageHead, QueryState, TabPanel, Tabs, t } from '@ab/web-kit';
import { SubscriptionHistory } from '@/features/sales/sales/subscriptions/SubscriptionHistory';
import type { SalesSubscriptionsProps } from './SalesSubscriptions.types';
import { SUBSCRIPTION_TABS_ID, useSalesSubscriptions } from './use-sales-subscriptions';

/** Two lists never mixed; no price or payment (docs/16). One list per view (docs/66 §1). */
export function SalesSubscriptions(props: SalesSubscriptionsProps) {
  const s = useSalesSubscriptions(props);
  return (
    <>
      <PageHead>
        <Cartouche>{t.sales.nav.subscriptions}</Cartouche>
      </PageHead>
      <Tabs
        label={t.sales.subscriptions.kinds}
        tabs={s.kinds}
        value={props.kind}
        onChange={props.onKind}
        idPrefix={SUBSCRIPTION_TABS_ID}
      />
      <TabPanel idPrefix={SUBSCRIPTION_TABS_ID} value={props.kind}>
        <QueryState query={s.list} errorText={t.sales.loadFailed}>
          {(rows) => (
            <DataTable
              // A new kind starts with no sort or filter.
              key={props.kind}
              stacked
              clientSort
              clientFilter
              columns={s.columns}
              data={rows}
              getRowId={(row) => row.id}
              emptyText={s.emptyText}
            />
          )}
        </QueryState>
      </TabPanel>
      {s.openHistory && (
        <SubscriptionHistory
          key={s.openHistory}
          id={s.openHistory}
          name={s.historyName}
          onClose={s.closeHistory}
        />
      )}
    </>
  );
}
