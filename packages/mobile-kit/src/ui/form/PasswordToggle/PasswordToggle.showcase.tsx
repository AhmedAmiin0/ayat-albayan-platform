import { View } from 'react-native';
import { space, useTheme } from '../../../theme';
import { PasswordToggle } from './PasswordToggle';

const frame = { height: 48, gap: space[2] } as const;

/**
 * A hidden and a shown toggle at the inline end of a field-high row, and an LTR row, in the
 * current scheme (flip the device to dark). Each is a 44 pt toggle button; a press only washes it.
 */
export function PasswordToggleShowcase() {
  const { color } = useTheme();
  const none = () => undefined;
  return (
    <View style={{ gap: space[3], padding: space[4], backgroundColor: color.raised }}>
      <View style={frame}>
        <PasswordToggle shown={false} onToggle={none} />
      </View>
      <View style={frame}>
        <PasswordToggle shown onToggle={none} />
      </View>
      <View testID="showcase-ltr" style={[frame, { direction: 'ltr' }]}>
        <PasswordToggle shown={false} onToggle={none} />
      </View>
    </View>
  );
}
