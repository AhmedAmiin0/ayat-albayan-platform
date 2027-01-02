import { View } from 'react-native';
import type { WordChipProps } from './WordChip.types';
import { WORD_CHIP } from './word-chip.style';

/** The chip of a lesson's row, held to its width. */
export function WordChip({ children }: WordChipProps) {
  return (
    <View testID="word-chip" style={WORD_CHIP}>
      {children}
    </View>
  );
}
