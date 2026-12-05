import { Pressable } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { t } from '../../../lib/i18n/i18n';
import { EYE, STRIKE } from './password-toggle.paths';
import type { PasswordToggleProps } from './PasswordToggle.types';
import { usePasswordToggle } from './use-password-toggle';

/**
 * The eye at the inline-end of a password Field: a 44pt toggle that shows the typed text (an open
 * eye while hidden, struck through once shown). One spoken name; the checked state says which.
 */
export function PasswordToggle({ shown, onToggle }: PasswordToggleProps) {
  const look = usePasswordToggle(shown);
  return (
    <Pressable
      testID="password-toggle"
      accessibilityRole="togglebutton"
      accessibilityLabel={t.auth.showPassword}
      accessibilityState={{ checked: shown }}
      onPress={onToggle}
      hitSlop={4}
      style={look.frame}
    >
      <Svg
        viewBox="0 0 24 24"
        width={20}
        height={20}
        fill="none"
        stroke={look.ink}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <Path d={EYE} />
        {look.strike ? <Path d={STRIKE} /> : null}
      </Svg>
    </Pressable>
  );
}
