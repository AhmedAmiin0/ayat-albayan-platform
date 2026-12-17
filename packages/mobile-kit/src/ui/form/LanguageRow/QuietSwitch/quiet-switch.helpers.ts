import type { PressableStateCallbackType, ViewStyle } from 'react-native';
import { shape, type Palette } from '../../../../theme';
import { pressScale } from '../../../primitives/Button';

export const quietPressStyle =
  (color: Pick<Palette, 'sunk'>) =>
  ({ pressed }: PressableStateCallbackType): ViewStyle => ({
    alignSelf: 'center',
    justifyContent: 'center',
    minHeight: shape.control.touch,
    paddingHorizontal: 16,
    borderRadius: shape.radius.md,
    backgroundColor: pressed ? color.sunk : 'transparent',
    transform: [{ scale: pressScale(pressed, false) }],
  });
