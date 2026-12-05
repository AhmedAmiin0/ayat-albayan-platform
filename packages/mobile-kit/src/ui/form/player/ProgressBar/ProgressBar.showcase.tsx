import { View } from 'react-native';
import { space, useTheme } from '../../../../theme';
import { ProgressBar } from './ProgressBar';

/**
 * An empty, a half-played and an unknown-length bar, and an LTR bar, in the current scheme
 * (flip the device to dark). Each bar is a 44 pt adjustable target.
 */
export function ProgressBarShowcase() {
  const { color } = useTheme();
  const none = () => undefined;
  return (
    <View style={{ gap: space[3], padding: space[4], backgroundColor: color.raised }}>
      <ProgressBar position={0} duration={120} seek={none} />
      <ProgressBar position={60} duration={120} seek={none} />
      <ProgressBar position={0} duration={0} seek={none} />
      <View testID="showcase-ltr" style={{ direction: 'ltr' }}>
        <ProgressBar position={30} duration={120} seek={none} />
      </View>
    </View>
  );
}
