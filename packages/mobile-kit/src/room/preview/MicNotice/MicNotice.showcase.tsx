import { View } from 'react-native';
import { space, useTheme } from '../../../theme';
import { MicNotice } from './MicNotice';

const noop = () => undefined;

/**
 * Every problem on the room's cover, in an Arabic and an LTR row, in the current scheme; the last
 * one as inside the room, where it can be closed. Nothing moves, so reduced motion changes nothing.
 */
export function MicNoticeShowcase() {
  const { color } = useTheme();
  return (
    <View style={{ gap: space[6], padding: space[6], backgroundColor: color.cover }}>
      {(['rtl', 'ltr'] as const).map((direction) => (
        <View key={direction} testID={`showcase-${direction}`} style={{ direction, gap: space[4] }}>
          <MicNotice problem="denied" onFix={noop} />
          <MicNotice problem="blocked" onFix={noop} />
          <MicNotice problem="failed" onFix={noop} onClose={noop} />
        </View>
      ))}
    </View>
  );
}
