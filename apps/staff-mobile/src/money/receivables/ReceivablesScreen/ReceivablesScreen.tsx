import type { ReceivableRow } from '@ab/money';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  BackButton,
  EmptyState,
  ErrorState,
  LazyList,
  Screen,
  ScreenHeader,
  t,
} from '@ab/mobile-kit';
import { SearchField } from '@/core/ui/form/SearchField';
import { useReceivables } from '@/money/shared/queries';
import { ReceivableItem } from '@/money/receivables/ReceivableItem';
import { filterReceivables } from '@/money/receivables/receivables';
import { ReceivablesSummary } from '@/money/receivables/ReceivablesSummary';
import { ListEmptySlot } from '@/core/ui/feedback/ListEmptySlot';

const renderRow = ({ item }: { item: ReceivableRow }) => <ReceivableItem row={item} />;

/** Sorted by the API, biggest debt first; the list is one answer so search filters locally. */
export function ReceivablesScreen() {
  const [search, setSearch] = useState('');
  const q = useReceivables();
  const all = q.data?.rows;
  const rows = useMemo(() => filterReceivables(all ?? [], search), [all, search]);
  const empty = search ? t.common.notFound : t.mobileMoney.receivablesEmpty;
  return (
    <Screen list>
      <ScreenHeader
        title={t.mobileMoney.receivablesTitle}
        size="h2"
        connecting
        count={all?.length}
        leading={<BackButton onPress={() => router.back()} />}
      />
      <SearchField compact onSearch={setSearch} label={t.mobileMoney.receivablesSearch} />
      <LazyList
        data={rows}
        keyExtractor={(r) => r.id}
        renderItem={renderRow}
        refreshing={q.isRefetching}
        onRefresh={() => void q.refetch()}
        ListHeaderComponent={q.data ? <ReceivablesSummary view={q.data} /> : null}
        ListEmptyComponent={
          <ListEmptySlot
            loaded={q.data !== undefined}
            failed={q.isError}
            empty={<EmptyState title={empty} />}
            error={<ErrorState onRetry={() => void q.refetch()} />}
          />
        }
      />
    </Screen>
  );
}
