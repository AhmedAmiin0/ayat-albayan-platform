import { Children } from 'react';
import { ScrollView, View } from 'react-native';
import { SPREAD } from './scroll-row.helpers';
import type { ScrollRowProps } from './ScrollRow.types';
import { useScrollRow } from './use-scroll-row';

export function ScrollRow({ role, accessibilityLabel, fit, children, follow }: ScrollRowProps) {
  const r = useScrollRow(follow);
  const spread = fit ? SPREAD : { gap: 8 };
  const pills = Children.toArray(children);
  return (
    <ScrollView
      ref={r.ref}
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel}
      // RN gives a horizontal ScrollView flexGrow 1, which stretched pills beside a flex: 1 list.
      style={{ flexGrow: 0, flexShrink: 0 }}
      contentContainerStyle={{ ...spread, paddingVertical: 4 }}
    >
      {follow
        ? pills.map((pill, i) => {
            const value = follow.values[i] ?? String(i);
            return (
              <View
                key={value}
                testID={`pill-slot-${value}`}
                onLayout={(e) => r.onSlotLayout(value, e)}
              >
                {pill}
              </View>
            );
          })
        : children}
    </ScrollView>
  );
}
