import { Pressable } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { type, useTheme } from '../../../../theme';
import { AppText } from '../../../primitives/AppText';
import { quietPressStyle } from './quiet-switch.helpers';
import type { QuietSwitchProps } from './QuietSwitch.types';

/**
 * The signed-out switch: centred ink-2 text at the 44pt touch size, so it never reads as a second
 * sign-in action beside the green ghost buttons. The name is spoken in its own language (iOS).
 */
export function QuietSwitch({ other, onPress }: QuietSwitchProps) {
  const { color } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLanguage={other}
      onPress={onPress}
      style={quietPressStyle(color)}
    >
      <AppText
        style={{
          fontFamily: type.ui[500],
          fontSize: type.size.sm,
          lineHeight: type.lineHeight(type.size.sm),
          color: color.ink2,
        }}
      >
        {t.language[other]}
      </AppText>
    </Pressable>
  );
}
