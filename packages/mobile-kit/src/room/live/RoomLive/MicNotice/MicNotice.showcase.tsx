import { View } from 'react-native';
import { space, useTheme } from '../../../../theme';
import type { MicOff } from '../../../model/mic';
import { MicNotice } from './MicNotice';

const noop = () => undefined;
const STATES: readonly MicOff[] = [
  { problem: 'denied', trying: false, said: 1 },
  { problem: 'blocked', trying: false, said: 1 },
  { problem: 'failed', trying: false, said: 1 },
  { problem: 'off', trying: false, said: 1 },
  { problem: 'failed', trying: true, said: 1 },
];

/**
 * Every problem on the room's cover, in an Arabic and an LTR row, in the current scheme; the last
 * one during a new try. Nothing moves, so reduced motion changes nothing.
 */
export function MicNoticeShowcase() {
  const { color } = useTheme();
  return (
    <View style={{ gap: space[6], padding: space[6], backgroundColor: color.cover }}>
      {(['rtl', 'ltr'] as const).map((direction) => (
        <View key={direction} testID={`showcase-${direction}`} style={{ direction, gap: space[4] }}>
          {STATES.map((off) => (
            <View key={`${off.problem}-${String(off.trying)}`}>
              <MicNotice off={off} onFix={noop} onSettings={noop} onClose={noop} />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}
