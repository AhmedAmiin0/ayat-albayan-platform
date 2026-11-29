import { ScrollView, View } from 'react-native';
import { PillButton, type FilterPill } from '../PillButton';
import type { FilterPillsProps } from './FilterPills.types';

export type { FilterPill } from '../PillButton';

/** `fit`: the row spans the width, its pills spread with the slack between them. */
const SPREAD = { flexGrow: 1, justifyContent: 'space-between', gap: 4 } as const;

/**
 * Single-choice pills (docs/07 §12 Today, §9 fihris under 900px): tabs or radios. Filters scroll
 * sideways in one row; a picker passes `wrap` and shows every option.
 */
export function FilterPills<V extends string>({
  items,
  value,
  onChange,
  accessibilityLabel,
  role = 'tablist',
  wrap = false,
  fit = false,
}: FilterPillsProps<V>) {
  const radio = role === 'radiogroup';
  const pills = items.map((item) => (
    <PillButton
      key={item.value}
      item={item}
      selected={item.value === value}
      radio={radio}
      tight={fit}
      onPress={onChange}
    />
  ));
  if (wrap) {
    return (
      <View
        accessibilityRole={role}
        accessibilityLabel={accessibilityLabel}
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingVertical: 4 }}
      >
        {pills}
      </View>
    );
  }
  const spread = fit ? SPREAD : { gap: 8 };
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel}
      // RN gives a horizontal ScrollView flexGrow 1, which stretched pills beside a flex: 1 list.
      style={{ flexGrow: 0, flexShrink: 0 }}
      contentContainerStyle={{ ...spread, paddingVertical: 4 }}
    >
      {pills}
    </ScrollView>
  );
}
