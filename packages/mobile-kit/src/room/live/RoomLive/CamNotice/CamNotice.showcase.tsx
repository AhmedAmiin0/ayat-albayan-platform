import { View } from 'react-native';
import { space, useTheme } from '../../../../theme';
import type { CamOff } from '../../../model/mic';
import { CamNotice } from './CamNotice';

const noop = () => undefined;
const STATES: readonly CamOff[] = [
  { problem: 'denied', said: 1 },
  { problem: 'blocked', said: 1 },
];

/** Both refusals on the room's cover, in an Arabic and an LTR row, in the current scheme. */
export function CamNoticeShowcase() {
  const { color } = useTheme();
  return (
    <View style={{ gap: space[6], padding: space[6], backgroundColor: color.cover }}>
      {(['rtl', 'ltr'] as const).map((direction) => (
        <View key={direction} testID={`showcase-${direction}`} style={{ direction, gap: space[4] }}>
          {STATES.map((off) => (
            <View key={off.problem}>
              <CamNotice off={off} onFix={noop} onSettings={noop} onClose={noop} />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}
