import type { PressableStateCallbackType, ViewStyle } from 'react-native';
import { shape, type Palette } from '../../../theme';

export const EYE =
  'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z';

export const togglePressStyle =
  (color: Pick<Palette, 'lapisWash'>) =>
  ({ pressed }: PressableStateCallbackType): ViewStyle => ({
    position: 'absolute',
    top: 0,
    bottom: 0,
    end: 0,
    width: shape.control.touch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: shape.radius.md,
    backgroundColor: pressed ? color.lapisWash : 'transparent',
  });
