import type { MediaChoice } from '@ab/web-kit/classroom/room/components/room-types';
import { useDeviceControls } from '@ab/web-kit/classroom/entry/use-device-check';
import { useWarmRoomEngine } from '@ab/web-kit/classroom/room/engine';

const FIRST: MediaChoice = { mic: true, cam: true };

/** The devices to join with; the call's SDK loads while they are picked. */
export function useDeviceCheck() {
  useWarmRoomEngine();
  const check = useDeviceControls(FIRST);
  return { check };
}
