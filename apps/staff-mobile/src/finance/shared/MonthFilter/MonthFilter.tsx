import { View } from 'react-native';
import { t, FilterPills, space } from '@ab/mobile-kit';
import { MonthPicker } from '@/finance/shared/MonthPicker';
import { monthOf, spanOf, spanPills } from './month-filter.helpers';
import type { MonthFilterProps } from './MonthFilter.types';

/** An empty month means every month. */
export function MonthFilter({ month, latest, onChange }: MonthFilterProps) {
  const items = spanPills();
  const span = spanOf(month);
  return (
    <View style={{ gap: space[2] }}>
      <FilterPills
        items={items}
        value={span}
        onChange={(next) => onChange(monthOf(next, latest))}
        accessibilityLabel={t.assistants.ledger.month}
      />
      {span === 'all' ? null : <MonthPicker month={month} latest={latest} onChange={onChange} />}
    </View>
  );
}
