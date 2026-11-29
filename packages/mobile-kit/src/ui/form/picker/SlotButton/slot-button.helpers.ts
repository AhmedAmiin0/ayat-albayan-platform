import type { PressableStateCallbackType, ViewStyle } from 'react-native';
import { shape, type Palette } from '../../../../theme';

interface SlotPress {
  color: Pick<Palette, 'inverse' | 'ruleInput' | 'sunk' | 'raised'>;
  selected: boolean;
}

/** Picked reads inverse; an idle slot darkens while pressed (docs/07 §6). */
export const slotPressStyle =
  ({ color, selected }: SlotPress) =>
  ({ pressed }: PressableStateCallbackType): ViewStyle => {
    const idle = pressed ? color.sunk : color.raised;
    return {
      minHeight: shape.control.touch,
      minWidth: 88,
      paddingHorizontal: 12,
      paddingVertical: 6,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: shape.radius.md,
      borderWidth: 1,
      borderColor: selected ? color.inverse : color.ruleInput,
      backgroundColor: selected ? color.inverse : idle,
    };
  };
