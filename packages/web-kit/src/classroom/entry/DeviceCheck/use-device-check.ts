import type { MediaChoice } from '@ab/web-kit/classroom/room/components/room-types';
import { useDeviceControls } from '@ab/web-kit/classroom/entry/use-device-check';
import { useDeviceTrace } from '@ab/web-kit/classroom/room/device-trouble';
import { useWarmRoomEngine } from '@ab/web-kit/classroom/room/engine';
import type { Props } from './DeviceCheck.types';

const FIRST: MediaChoice = { mic: true, cam: true };

/** The devices to join with; the call's SDK loads while they are picked. */
export function useDeviceCheck({ join }: Pick<Props, 'join'>) {
  useWarmRoomEngine();
  const trace = useDeviceTrace(join);
  const check = useDeviceControls(FIRST, (failure) => trace('failed', failure));
  return { check };
}
