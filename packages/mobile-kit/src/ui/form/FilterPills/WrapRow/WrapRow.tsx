import { View } from 'react-native';
import type { WrapRowProps } from './WrapRow.types';

export function WrapRow({ role, accessibilityLabel, children }: WrapRowProps) {
  return (
    <View
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel}
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingVertical: 4 }}
    >
      {children}
    </View>
  );
}
