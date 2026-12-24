import { ScrollView } from 'react-native';
import { DENSE_GAP, SPREAD } from './scroll-row.helpers';
import type { ScrollRowProps } from './ScrollRow.types';

export function ScrollRow({ role, accessibilityLabel, fit, dense, children }: ScrollRowProps) {
  const spread = fit ? SPREAD : { gap: dense ? DENSE_GAP : 8 };
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel}
      // RN gives a horizontal ScrollView flexGrow 1, which stretched pills beside a flex: 1 list.
      style={{ flexGrow: 0, flexShrink: dense ? 1 : 0 }}
      contentContainerStyle={{ ...spread, paddingVertical: 4 }}
    >
      {children}
    </ScrollView>
  );
}
