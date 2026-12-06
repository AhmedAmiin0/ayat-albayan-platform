import { Drawer, QueryState, t } from '@ab/web-kit';
import { EditStartDateAction, EditUsedBeforeAction } from '@/features/finance/subscriptions';
import { HistoryEntryCard } from '@/features/sales/sales/subscriptions/HistoryEntryCard';
import type { SubscriptionHistoryProps } from './SubscriptionHistory.types';
import { useSubscriptionHistory } from './use-subscription-history';

/** The student's subscriptions oldest first, the opened one marked; kept in `?history=`. */
export function SubscriptionHistory(props: SubscriptionHistoryProps) {
  const h = useSubscriptionHistory(props);
  return (
    <Drawer title={h.title} onClose={props.onClose}>
      <QueryState query={h.history} errorText={t.sales.loadFailed}>
        {(data) => (
          <ol className="grid gap-3">
            {data.subscriptions.map((s) => (
              <HistoryEntryCard
                key={s.id}
                entry={s}
                current={s.id === data.subscription_id}
                action={
                  s.id === h.editableId ? (
                    <>
                      <EditUsedBeforeAction pkg={s} />
                      <EditStartDateAction pkg={s} />
                    </>
                  ) : null
                }
              />
            ))}
          </ol>
        )}
      </QueryState>
    </Drawer>
  );
}
