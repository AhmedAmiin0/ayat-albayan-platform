import { SUBSCRIPTION_STATUSES } from '@ab/catalog';
import { subscriptionStatusStyle, type SubscriptionView } from '@ab/money';
import { useCallback, useState } from 'react';
import {
  EmptyState,
  ErrorState,
  type FilterPill,
  FilterPills,
  LazyList,
  t,
} from '@ab/mobile-kit';
import { usePagedList } from '@/core/lib/query/use-paged-list';
import { useRenewalThreshold } from '@/payments/hooks/queries';
import { SearchField } from '@/core/ui/form/SearchField';
import type { SubscriptionFilter } from '@ab/client-core';
import { subscriptionParams } from '@/money/payments/filters';
import { SubscriptionItem } from './SubscriptionItem';
import { ListEmptySlot } from '@/core/ui/feedback/ListEmptySlot';

const PILLS: FilterPill<SubscriptionFilter | 'all'>[] = [
  { value: 'all', label: t.mobileMoney.filterAll },
  ...SUBSCRIPTION_STATUSES.map((s) => ({
    value: s,
    label: t.enums.subscriptionStatus[s],
    ...subscriptionStatusStyle[s],
  })),
  { value: 'partial', label: t.mobileMoney.filterPartial },
];

const keyOf = (s: SubscriptionView) => s.id;

/** Student-name search runs server side. */
export function SubscriptionsList() {
  const [filter, setFilter] = useState<SubscriptionFilter | 'all'>('all');
  const [search, setSearch] = useState('');
  const threshold = useRenewalThreshold();
  const list = usePagedList<SubscriptionView>({
    path: '/subscriptions',
    params: subscriptionParams(filter, search),
  });
  // Keyed by package because FlashList recycling would carry an open cancel confirm to another row.
  const renderItem = useCallback(
    ({ item }: { item: SubscriptionView }) => (
      <SubscriptionItem
        key={item.id}
        sub={item}
        {...(threshold === undefined ? {} : { threshold })}
      />
    ),
    [threshold],
  );
  const empty = search ? t.common.notFound : t.mobileMoney.subscriptionsEmpty;
  return (
    <>
      <SearchField compact onSearch={setSearch} label={t.mobileMoney.searchStudent} />
      <FilterPills
        items={PILLS}
        value={filter}
        onChange={setFilter}
        accessibilityLabel={t.mobileMoney.statusFilter}
      />
      <LazyList
        paged={list}
        keyExtractor={keyOf}
        renderItem={renderItem}
        ListEmptyComponent={
          <ListEmptySlot
            loaded={list.data !== undefined}
            failed={list.isError}
            empty={<EmptyState title={empty} />}
            error={<ErrorState onRetry={list.refresh} />}
          />
        }
      />
    </>
  );
}
