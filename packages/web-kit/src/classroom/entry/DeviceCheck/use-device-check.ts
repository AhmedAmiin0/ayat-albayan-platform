import type { MediaChoice } from '@ab/web-kit/classroom/room/components/room-types';
import { useDeviceControls } from '@ab/web-kit/classroom/entry/use-device-check';

const FIRST: MediaChoice = { mic: true, cam: true };
export function useDeviceCheck() {
  const check = useDeviceControls(FIRST);
  return { check };
}
