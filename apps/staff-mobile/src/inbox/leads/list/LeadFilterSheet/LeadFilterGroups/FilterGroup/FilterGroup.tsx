import { View } from 'react-native';
import { type, useTheme, AppText } from '@ab/mobile-kit';
import type { FilterGroupProps } from './FilterGroup.types';

export function FilterGroup({ label, children }: FilterGroupProps) {
  const { color } = useTheme();
  return (
    <View style={{ gap: 4 }}>
      <AppText style={{ fontFamily: type.ui[600], fontSize: type.size.sm, color: color.ink2 }}>
        {label}
      </AppText>
      {children}
    </View>
  );
}
