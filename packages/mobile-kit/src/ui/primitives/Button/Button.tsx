import { Pressable, View } from 'react-native';
import { type } from '../../../theme';
import { AppText } from '../AppText';
import type { ButtonProps } from './Button.types';
import { useButton } from './use-button';

/** docs/07 §6: the label box spans the button since Android wrapped shrink-wrapped labels. */
export function Button(props: ButtonProps) {
  const { off, busy, ink, pressStyle } = useButton(props);
  return (
    <Pressable
      ref={props.ref}
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel}
      accessibilityHint={props.accessibilityHint}
      accessibilityState={{ disabled: off, busy }}
      disabled={off}
      onPress={props.onPress}
      style={pressStyle}
    >
      {props.icon ? <View testID="button-icon">{props.icon(ink)}</View> : null}
      <AppText
        numberOfLines={1}
        style={{
          flexGrow: props.icon ? 0 : 1,
          flexShrink: 1,
          fontFamily: type.ui[600],
          fontSize: type.size.body,
          lineHeight: type.lineHeight(type.size.body),
          color: ink,
          textAlign: 'center',
        }}
      >
        {props.label}
      </AppText>
    </Pressable>
  );
}
