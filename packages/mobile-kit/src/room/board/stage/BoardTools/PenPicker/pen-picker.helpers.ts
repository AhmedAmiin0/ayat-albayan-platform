import type { ViewStyle } from 'react-native';
import { space } from '../../../../../theme';

const DOT = space[5];

/** A pen's colour as a round dot inside its swatch. */
export const dotOf = (ink: string): ViewStyle => ({
  width: DOT,
  height: DOT,
  borderRadius: DOT / 2,
  backgroundColor: ink,
});
