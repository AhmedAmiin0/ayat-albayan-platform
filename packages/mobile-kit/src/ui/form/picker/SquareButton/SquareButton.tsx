import { Pressable } from 'react-native';
import { useTheme } from '../../../../theme';
import { squarePressStyle } from './square-button.helpers';
import type { SquareButtonProps } from './SquareButton.types';

/**
 * A 44pt outlined square on the raised fill (docs/07 §4): the week arrows of a slot picker or a
 * calendar, a stepper's − and +. Disabled reads faded.
 */
export function SquareButton(props: SquareButtonProps) {
  const { label, hint, disabled = false, onPress, children } = props;
  const { color } = useTheme();
  const down = props.pressed === 'wash' ? color.lapisWash : color.sunk;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={squarePressStyle({ color, down, disabled })}
    >
      {children}
    </Pressable>
  );
}
