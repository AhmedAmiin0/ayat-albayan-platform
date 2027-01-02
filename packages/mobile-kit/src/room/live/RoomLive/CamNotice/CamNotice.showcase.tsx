import { View } from 'react-native';
import type { CamOff } from '../../../model/mic';
import { NoticeShowcase } from '../DeviceNotice/NoticeShowcase';
import { CamNotice } from './CamNotice';

const noop = () => undefined;
const STATES: readonly CamOff[] = [
  { problem: 'denied', trying: false, pressed: true, said: 1 },
  { problem: 'blocked', trying: false, pressed: true, said: 1 },
  { problem: 'failed', trying: false, pressed: true, said: 1 },
  { problem: 'failed', trying: true, pressed: true, said: 1 },
];

/** Every problem of the camera; the last one during a new try. */
export function CamNoticeShowcase() {
  return (
    <NoticeShowcase>
      {STATES.map((off) => (
        <View key={`${off.problem}-${String(off.trying)}`}>
          <CamNotice off={off} onFix={noop} onSettings={noop} onClose={noop} />
        </View>
      ))}
    </NoticeShowcase>
  );
}
