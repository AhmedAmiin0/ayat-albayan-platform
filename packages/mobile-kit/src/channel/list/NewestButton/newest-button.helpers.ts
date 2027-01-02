import type { ViewStyle } from 'react-native';
import { space } from '../../../theme';

/** Centred over the end of the list; only the button itself takes touches. */
export const FLOAT: ViewStyle = {
  position: 'absolute',
  bottom: space[3],
  start: 0,
  end: 0,
  alignItems: 'center',
};
