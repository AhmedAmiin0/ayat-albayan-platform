import { currentMonth } from '@/finance/shared/month';
import { MonthPicker } from '@/finance/shared/MonthPicker';
import { LazyList, t } from '@ab/mobile-kit';
import { LoadState } from '@/sales-money';
import type { StatementCan } from '@/assistants/statements/hooks/statement-can';
import { useStatementsPanel } from '@/assistants/statements/hooks/use-statements-panel';
import { StatementFilters } from './StatementFilters';
import { StatementItem } from './StatementItem';
import { StatementPaying } from './StatementPaying';
import type { AssistantRow } from '@ab/client-core';

interface StatementsPanelProps {
  assistants: readonly AssistantRow[];
  /** One salesperson's own page: no salesperson filter. */
  assistantId?: string;
  can: StatementCan;
  onNotice: (text: string) => void;
}

export function StatementsPanel({
  assistants,
  assistantId = '',
  can,
  onNotice,
}: StatementsPanelProps) {
  const p = useStatementsPanel({ assistantId, month: currentMonth(), onNotice });
  const { filter, list, rows, paying } = p;
  if (paying) return <StatementPaying statement={paying} onDone={p.paid} onCancel={p.stopPaying} />;
  return (
    <LazyList
      accessibilityLabel={t.assistants.tabs.statements}
      inset={false}
      gap={8}
      tabBar={false}
      endSpace={24}
      data={rows}
      keyExtractor={(s) => s.id}
      renderItem={({ item }) => (
        <StatementItem
          statement={item}
          can={can}
          onPay={() => p.pay(item.id)}
          onNotice={onNotice}
        />
      )}
      refreshing={list.isRefetching}
      onRefresh={() => void list.refetch()}
      ListHeaderComponent={
        <StatementFilters
          assistants={assistants}
          assistantId={assistantId}
          filter={filter}
          onChange={p.set}
          monthPicker={<MonthPicker month={filter.month} onChange={(month) => p.set({ month })} />}
          canWrite={can.write}
          onNotice={onNotice}
          rows={rows}
        />
      }
      ListEmptyComponent={
        <LoadState status={list} empty emptyTitle={t.assistants.statements.empty} />
      }
    />
  );
}
