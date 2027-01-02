import { View } from 'react-native';
import type { WordChipProps } from './WordChip.types';

const CHIP_MAX = 140;

/** A lesson row's chip, capped so a long word never squeezes the names at 390 pt. */
export function WordChip({ children }: WordChipProps) {
  return (
    <View testID="word-chip" style={{ maxWidth: CHIP_MAX }}>
      {children}
    </View>
  );
}
