import { useRef } from 'react';
import type { MediaChoice } from '@ab/web-kit/classroom/room/components/room-types';
import type { DeviceToggles, RunJob } from './use-room.types';

/** The microphone and camera buttons, and what each was last pressed to in this room. */
export function useDeviceToggles(run: RunJob): DeviceToggles {
  const pressed = useRef<Partial<MediaChoice>>({});
  return {
    pressed,
    toggleMic: () =>
      run((c) => {
        const on = !c.snapshot().micOn;
        pressed.current.mic = on;
        return c.setMic(on);
      }, 'mic'),
    toggleCamera: () =>
      run((c) => {
        const on = !c.snapshot().camOn;
        pressed.current.cam = on;
        return c.setCamera(on);
      }, 'cam'),
  };
}
