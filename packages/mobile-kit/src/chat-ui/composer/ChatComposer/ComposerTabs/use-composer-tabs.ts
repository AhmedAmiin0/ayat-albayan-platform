import type { TextStyle, ViewStyle } from 'react-native';
import { shape, space, type, useTheme } from '../../../../theme';
import type { ComposerTabsProps } from '../ChatComposer.types';

export function useComposerTabs({ tabs }: ComposerTabsProps) {
  const { color } = useTheme();
  return {
    items: tabs ?? [],
    row: { flexDirection: 'row', gap: space[1] / 2 } satisfies ViewStyle,
    tabStyle: (on: boolean): ViewStyle => ({
      minHeight: shape.control.touch,
      justifyContent: 'center',
      paddingHorizontal: space[3],
      borderBottomWidth: shape.stroke.bold,
      borderBottomColor: on ? color.lapis : 'transparent',
    }),
    textStyle: (on: boolean): TextStyle => ({
      fontFamily: type.ui[on ? 700 : 400],
      fontSize: type.size.sm,
      color: on ? color.ink : color.ink3,
    }),
  };
}
