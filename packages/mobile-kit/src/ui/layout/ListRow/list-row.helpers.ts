import type { PressableStateCallbackType, StyleProp, ViewStyle } from 'react-native';
import type { Palette } from '../../../theme';

type RowInk = Pick<Palette, 'rule' | 'raised' | 'sunk'>;

/** Inside an inset group the group draws the fill and the rules between rows. */
export function listRowStyle(color: RowInk, inset: boolean): ViewStyle {
  return {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    ...(inset
      ? null
      : { borderBottomWidth: 1, borderBottomColor: color.rule, backgroundColor: color.raised }),
  };
}

export const listRowPressStyle =
  (row: ViewStyle, color: Pick<Palette, 'sunk'>) =>
  ({ pressed }: PressableStateCallbackType): StyleProp<ViewStyle> => [
    row,
    pressed ? { backgroundColor: color.sunk, opacity: 0.85 } : null,
  ];
