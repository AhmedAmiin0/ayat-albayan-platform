import { View } from 'react-native';
import type { PillSlotProps } from './PillSlot.types';

/** One pill of a following row: reports where it was laid out. */
export function PillSlot({ value, onLayout, children }: PillSlotProps) {
  return (
    <View testID={`pill-slot-${value}`} onLayout={(e) => onLayout(value, e)}>
      {children}
    </View>
  );
}
