import { View } from 'react-native';
import { space, useTheme } from '../../../theme';
import { BarCard } from './BarCard';

/**
 * The reconnecting card in each phase, in Arabic and in an LTR row, in the current scheme (flip the
 * device to dark). The still row is what Reduce Motion shows. The card is read whole as one polite
 * live message and takes no touches, so it has no target size of its own.
 */
export function BarCardShowcase() {
  const { color } = useTheme();
  return (
    <View style={{ gap: space[2], padding: space[4], backgroundColor: color.margin }}>
      <BarCard phase="connecting" still={false} gutter={0} />
      <BarCard phase="check" still={false} gutter={0} />
      <BarCard phase="connected" still={false} gutter={0} />
      <View testID="showcase-ltr" style={{ direction: 'ltr' }}>
        <BarCard phase="connecting" still={false} gutter={0} />
      </View>
      <View testID="showcase-still">
        <BarCard phase="connecting" still gutter={0} />
      </View>
    </View>
  );
}
