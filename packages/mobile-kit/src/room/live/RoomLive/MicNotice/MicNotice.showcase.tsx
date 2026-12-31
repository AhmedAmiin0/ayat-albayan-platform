import { View } from 'react-native';
import type { MicOff } from '../../../model/mic';
import { NoticeShowcase } from '../DeviceNotice/NoticeShowcase';
import { MicNotice } from './MicNotice';

const noop = () => undefined;
const STATES: readonly MicOff[] = [
  { problem: 'denied', trying: false, said: 1 },
  { problem: 'blocked', trying: false, said: 1 },
  { problem: 'failed', trying: false, said: 1 },
  { problem: 'off', trying: false, said: 1 },
  { problem: 'failed', trying: true, said: 1 },
];

/** Every problem of the microphone; the last one during a new try. */
export function MicNoticeShowcase() {
  return (
    <NoticeShowcase>
      {STATES.map((off) => (
        <View key={`${off.problem}-${String(off.trying)}`}>
          <MicNotice off={off} onFix={noop} onSettings={noop} onClose={noop} />
        </View>
      ))}
    </NoticeShowcase>
  );
}
