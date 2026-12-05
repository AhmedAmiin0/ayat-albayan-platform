import { View } from 'react-native';
import { space, useTheme } from '../../../theme';
import { ListRowTitle } from './ListRowTitle';

const open = { onPress: () => undefined, label: 'فتح ملف الطالب سهيلة' };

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
      <ListRowTitle title="سهيلة" meta="AB-1001" link={open} />
      <View testID="showcase-ltr" style={{ direction: 'ltr' }}>
        <ListRowTitle title="Suhaila" meta="AB-1002" link={{ ...open, label: 'Open Suhaila' }} />
      </View>
    </View>
  );
}
