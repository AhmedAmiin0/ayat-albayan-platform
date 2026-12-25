import type { MediaChoice } from '@ab/web-kit/classroom/room/components/room-types';
import type { Props } from './DeviceCheck.types';
import { useDeviceControls } from '@ab/web-kit/classroom/entry/use-device-check';
import { useWarmRoomEngine } from '@ab/web-kit/classroom/room/engine';

const FIRST: MediaChoice = { mic: true, cam: true };

/** The devices to join with; the call's SDK loads while they are picked. */
export function useDeviceCheck({ join }: Pick<Props, 'join'>) {
  useWarmRoomEngine(join);
  const check = useDeviceControls(FIRST);
  return { check };
}
