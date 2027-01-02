import { View } from 'react-native';
import { space, useTheme } from '../../../theme';
import { NewestButton } from './NewestButton';

const noop = () => undefined;

/** The current scheme (flip the device to dark) over the chat's ground, and an LTR copy. */
export function NewestButtonShowcase() {
  const { color } = useTheme();
  const ground = { height: space[7] + space[6], backgroundColor: color.margin };
  return (
    <View style={{ gap: space[3] }}>
      <View style={ground}>
        <NewestButton shown onPress={noop} />
      </View>
      <View testID="showcase-ltr" style={{ ...ground, direction: 'ltr' }}>
        <NewestButton shown onPress={noop} />
      </View>
    </View>
  );
}
