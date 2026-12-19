import { Pressable } from 'react-native';
import type { IconButtonProps } from './IconButton.types';
import { useIconButton } from './use-icon-button';

/** A 44pt square (circle when filled) holding one drawn icon, for rows with no room for a label. */
export function IconButton(props: IconButtonProps) {
  const { off, hitSlop, pressStyle } = useIconButton(props);
  return (
    <Pressable
      testID={props.testID}
      accessibilityRole="button"
      accessibilityLabel={props.label}
      accessibilityState={{ disabled: off, selected: props.selected }}
      disabled={off}
      onPress={props.onPress}
      hitSlop={hitSlop}
      style={pressStyle}
    >
      {props.children}
    </Pressable>
  );
}
