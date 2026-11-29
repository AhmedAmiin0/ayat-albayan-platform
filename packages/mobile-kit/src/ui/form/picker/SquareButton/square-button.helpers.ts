import type { PressableStateCallbackType, ViewStyle } from 'react-native';
import { shape, type Palette } from '../../../../theme';

interface SquarePress {
  color: Pick<Palette, 'ruleInput' | 'raised'>;
  down: string;
  disabled: boolean;
}

export const squarePressStyle =
  ({ color, down, disabled }: SquarePress) =>
  ({ pressed }: PressableStateCallbackType): ViewStyle => ({
    opacity: disabled ? 0.45 : 1,
    width: shape.control.touch,
    height: shape.control.touch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: shape.radius.md,
    borderWidth: 1,
    borderColor: color.ruleInput,
    backgroundColor: pressed ? down : color.raised,
  });
