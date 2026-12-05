import { View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { space, useTheme } from '../../../theme';
import { BackButton } from '../../navigation/BackButton';
import { ScreenHeader } from './ScreenHeader';

const noop = () => undefined;

/**
 * A screen title with its count and subtitle, a sheet title with its 44 pt back button at the
 * start, and an LTR row, in the current scheme (flip the device to dark). The title shrinks to one
 * line; the only motion is the reconnecting bar, which keeps its own Reduce Motion stills.
 */
export function ScreenHeaderShowcase() {
  const { color } = useTheme();
  return (
    <View style={{ gap: space[5], padding: space[4], backgroundColor: color.margin }}>
      <ScreenHeader title={t.mobile.today} count={3} subtitle={t.common.saved} />
      <ScreenHeader
        title={t.common.edit}
        size="h2"
        leading={<BackButton onPress={noop} />}
        connecting={false}
      />
      <View testID="showcase-ltr" style={{ direction: 'ltr' }}>
        <ScreenHeader title={t.mobile.today} connecting={false} />
      </View>
    </View>
  );
}
