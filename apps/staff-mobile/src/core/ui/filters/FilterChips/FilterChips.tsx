import { ScrollView } from 'react-native';
import { space, t } from '@ab/mobile-kit';
import { PillButton } from '@/core/ui/primitives/PillButton';
import { clearChipLabel } from '@/core/ui/filters/filter-words';
import type { FilterChipsProps } from './FilterChips.types';

/** One slim row of the active filters, each cleared by its ✕; nothing while none is on. */
export function FilterChips({ chips, testID = 'filter-chips' }: FilterChipsProps) {
  if (chips.length === 0) return null;
  return (
    <ScrollView
      horizontal
      testID={testID}
      accessibilityLabel={t.mobile.filters.chips}
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0, flexShrink: 0 }}
      contentContainerStyle={{ gap: space[2], paddingVertical: space[1] }}
    >
      {chips.map((chip) => (
        <PillButton
          key={chip.key}
          label={`${chip.label} ✕`}
          accessibilityLabel={clearChipLabel(chip.label)}
          onPress={chip.onClear}
        />
      ))}
    </ScrollView>
  );
}
