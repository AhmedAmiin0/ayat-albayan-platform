import { PAYOUT_STATUSES } from '@ab/catalog';
import { payoutStatusStyle } from '@ab/money';
import { View } from 'react-native';
import { t } from '@ab/mobile-kit';
import { AssistantPills } from '@/assistants/list/AssistantPills';
import { StatusPills } from '@/assistants/list/StatusPills';
import { generateTargets } from '@/assistants/statements/hooks/generate-targets';
import { GenerateBar } from '@/assistants/statements/components/GenerateBar';
import type { StatementFiltersProps } from './StatementFilters.types';

/** Salesperson, month and status filters, then the generate bar for those who may write. */
export function StatementFilters({
  assistants,
  assistantId,
  filter,
  onChange,
  monthPicker,
  canWrite,
  onNotice,
  rows,
}: StatementFiltersProps) {
  const chosen = assistantId || filter.assistantId;
  const ids = chosen ? [chosen] : assistants.map((a) => a.id);
  return (
    <View
      accessibilityLabel={t.assistants.statements.filters}
      style={{ gap: 8, paddingBottom: 12 }}
    >
      {assistantId ? null : (
        <AssistantPills
          assistants={assistants}
          value={filter.assistantId}
          onChange={(id) => onChange({ assistantId: id })}
        />
      )}
      {monthPicker}
      <StatusPills
        statuses={PAYOUT_STATUSES}
        labels={t.enums.payoutStatus}
        styles={payoutStatusStyle}
        value={filter.status}
        onChange={(status) => onChange({ status })}
      />
      {canWrite ? (
        <GenerateBar
          targets={generateTargets(ids, rows)}
          month={filter.month}
          hasRows={rows.length > 0}
          disabled={assistants.length === 0}
          onNotice={onNotice}
        />
      ) : null}
    </View>
  );
}
