import { sumByCurrency } from '@ab/core';
import { ASSISTANT_COMMISSION_STATUSES } from '@ab/money';
import { useState } from 'react';
import { View } from 'react-native';
import { LazyList, t } from '@ab/mobile-kit';
import { LoadState } from '@/sales-money';
import { currentMonth, MonthFilter } from '@/finance';
import { useCommissions } from '@/assistants/api/api';
import { AssistantPills } from '@/assistants/list/AssistantPills';
import { commissionStatusStyle } from './commission-style';
import { CommissionItem } from './CommissionItem';
import { CurrencyTotalsLine } from './CurrencyTotalsLine';
import { StatusPills } from '@/assistants/list/StatusPills';
import type { AssistantRow, LedgerFilter } from '@ab/client-core';

interface CommissionLedgerProps {
  /** The list for the salesperson filter; omit on one salesperson's page and pass `assistantId`. */
  assistants?: readonly AssistantRow[];
  assistantId?: string;
  canWrite: boolean;
  onNotice: (text: string) => void;
}

export function CommissionLedger({ assistants, assistantId = '', canWrite, onNotice }: CommissionLedgerProps) {
  const [filter, setFilter] = useState<LedgerFilter>({ assistantId, month: '', status: '' });
  const set = (patch: Partial<LedgerFilter>) => setFilter((f) => ({ ...f, ...patch }));
  const list = useCommissions({ ...filter, assistantId: assistantId || filter.assistantId });
  const rows = list.data ?? [];
  const L = t.assistants.ledger;
  return (
    <LazyList
      accessibilityLabel={t.assistants.tabs.commissions}
      inset={false}
      gap={8}
      tabBar={false}
      data={rows}
      keyExtractor={(c) => c.id}
      renderItem={({ item }) => <CommissionItem commission={item} canWrite={canWrite}
        onNotice={onNotice} />}
      refreshing={list.isRefetching}
      onRefresh={() => void list.refetch()}
      ListHeaderComponent={
        <View accessibilityLabel={L.filters} style={{ gap: 8, paddingBottom: 12 }}>
          {assistants && !assistantId ? (
            <AssistantPills
              assistants={assistants}
              value={filter.assistantId}
              onChange={(id) => set({ assistantId: id })}
            />
          ) : null}
          <MonthFilter
            month={filter.month}
            latest={currentMonth()}
            onChange={(month) => set({ month })}
          />
          <StatusPills
            statuses={ASSISTANT_COMMISSION_STATUSES}
            labels={L.status}
            styles={commissionStatusStyle}
            value={filter.status}
            onChange={(status) => set({ status })}
          />
        </View>
      }
      ListEmptyComponent={<LoadState status={list} empty emptyTitle={L.empty} />}
      ListFooterComponent={
        rows.length > 0 ? <CurrencyTotalsLine label={L.total} totals={sumByCurrency(rows, (r) => r.status === 'earned')} /> : <View style={{ height: 24 }} />
      }
    />
  );
}
