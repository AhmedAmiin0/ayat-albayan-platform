import type { PressableStateCallbackType, ViewStyle } from 'react-native';
import type { Palette } from '../../../theme';

export const menuRowStyle =
  (color: Pick<Palette, 'sunk'>) =>
  ({ pressed }: PressableStateCallbackType): ViewStyle => ({
    minHeight: 48,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: pressed ? color.sunk : 'transparent',
  });
