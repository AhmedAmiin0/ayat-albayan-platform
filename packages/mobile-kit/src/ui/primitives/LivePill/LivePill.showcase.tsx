import { View } from 'react-native';
import { space, type, useTheme } from '../../../theme';
import { AppText } from '../AppText';
import { LivePill } from './LivePill';

const ROW = { flexDirection: 'row', alignItems: 'center', gap: space[2] } as const;

/**
 * Beside a name as a chat list row holds it, in the current scheme (flip the device to dark), with
 * an LTR row. Not a target (the row is); the word is read, the dot is hidden; nothing animates.
 */
export function LivePillShowcase() {
  const { color } = useTheme();
  const name = { color: color.ink, fontFamily: type.ui[600] };
  return (
    <View style={{ gap: space[2], padding: space[4], backgroundColor: color.margin }}>
      <View style={ROW}>
        <AppText style={name}>سهيلة</AppText>
        <LivePill />
      </View>
      <View testID="showcase-ltr" style={[ROW, { direction: 'ltr' }]}>
        <AppText style={name}>Suhaila</AppText>
        <LivePill />
      </View>
    </View>
  );
}
