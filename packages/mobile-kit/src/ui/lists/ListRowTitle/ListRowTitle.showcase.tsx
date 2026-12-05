import { View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { space, useTheme } from '../../../theme';
import { ListRowTitle } from './ListRowTitle';

const openFor = (name: string) => ({
  onPress: () => undefined,
  label: t.portal.app.home.open.replace('{name}', name),
});

/**
 * A plain row with its code, a quiet phone meta, a linked header with its 44 pt target and an LTR
 * row, in the current scheme (flip the device to dark). The title has no motion; a press only dims.
 */
export function ListRowTitleShowcase() {
  const { color } = useTheme();
  return (
    <View style={{ gap: space[4], padding: space[4], backgroundColor: color.raised }}>
      <ListRowTitle title="سهيلة" meta="AB-1001" metaStrong />
      <ListRowTitle title="سهيلة" meta="+201001234567" />
      <ListRowTitle title="سهيلة" meta="AB-1001" link={openFor('سهيلة')} />
      <View testID="showcase-ltr" style={{ direction: 'ltr' }}>
        <ListRowTitle title="Suhaila" meta="AB-1002" link={openFor('Suhaila')} />
      </View>
    </View>
  );
}
