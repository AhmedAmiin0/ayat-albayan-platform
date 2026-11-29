import { Pressable } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { t } from '../../../lib/i18n/i18n';
import { useTheme } from '../../../theme';
import type { PasswordToggleProps } from './PasswordToggle.types';
import { EYE, togglePressStyle } from './password-toggle.helpers';

/**
 * The eye at the inline-end of a password Field: a 44pt toggle that shows the typed text (an open
 * eye while hidden, struck through once shown). One spoken name; the checked state says which.
 */
export function PasswordToggle({ shown, onToggle }: PasswordToggleProps) {
  const { color } = useTheme();
  return (
    <Pressable
      testID="password-toggle"
      accessibilityRole="togglebutton"
      accessibilityLabel={t.auth.showPassword}
      accessibilityState={{ checked: shown }}
      onPress={onToggle}
      hitSlop={4}
      style={togglePressStyle(color)}
    >
      <Svg
        viewBox="0 0 24 24"
        width={20}
        height={20}
        fill="none"
        stroke={color.ink2}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <Path d={EYE} />
        {shown ? <Path d="M4 4l16 16" /> : null}
      </Svg>
    </Pressable>
  );
}
