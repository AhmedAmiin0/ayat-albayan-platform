import { useState } from 'react';
import type {
  MediaChoice,
  MediaDevice,
  MediaFailure,
} from '@ab/web-kit/classroom/room/components/room-types';
import type { DeviceTrouble } from '@ab/web-kit/classroom/room/device-trouble';
import { troubleOf, type ProbeState } from './media-probe';
import type { JoinPick } from './saved-choice';
import { useMediaProbe } from './use-media-probe';

interface Pick {
  on: boolean;
  id: string | undefined;
  /** Every change asks again (a fresh request never shows a stale answer). */
  attempt: number;
}

export interface DeviceControl {
  device: MediaDevice;
  on: boolean;
  id: string | undefined;
  state: ProbeState;
  /** Why it did not open; null while it is fine. */
  trouble: DeviceTrouble | null;
  toggle: () => void;
  choose: (id: string) => void;
}

const bump = (p: Pick, patch: Partial<Pick>): Pick => ({ ...p, ...patch, attempt: p.attempt + 1 });

type OnFault = (failure: MediaFailure) => void;
interface DeviceInput {
  on: boolean;
  id: string | undefined;
  onFault: OnFault | undefined;
}

function useDevice(device: MediaDevice, { on, id, onFault }: DeviceInput) {
  const [pick, setPick] = useState<Pick>({ on, id, attempt: 0 });
  const { on: enabled, id: deviceId, attempt } = pick;
  const state = useMediaProbe({ device, enabled, deviceId, attempt, onFault });
  const control: DeviceControl = {
    device,
    on: pick.on,
    id: pick.id,
    state,
    trouble: troubleOf(device, state),
    toggle: () => setPick((p) => bump(p, { on: !p.on })),
    choose: (next) => setPick((p) => bump(p, { id: next })),
  };
  return { control, retry: () => setPick((p) => bump(p, {})) };
}

/** Joins with it only if it is on and opened without trouble. */
const usable = (c: DeviceControl): boolean => c.on && c.trouble === null;

export interface DeviceCheckController {
  mic: DeviceControl;
  cam: DeviceControl;
  /** The devices that did not open, microphone first. */
  troubles: DeviceTrouble[];
  /** The browser owes an answer about one of them. */
  asking: boolean;
  /** Asks again for the devices that are on, after allowing them in the browser. */
  retry: () => void;
  /** Remembered only when no device had a problem. */
  choice: () => JoinPick;
}

/** Microphone and camera, each on or off and on which device. */
export function useDeviceControls(initial: MediaChoice, onFault?: OnFault): DeviceCheckController {
  const mic = useDevice('mic', { on: initial.mic, id: initial.micId, onFault });
  const cam = useDevice('cam', { on: initial.cam, id: initial.camId, onFault });
  const troubles = [mic.control.trouble, cam.control.trouble].filter((x) => x !== null);
  return {
    mic: mic.control,
    cam: cam.control,
    troubles,
    asking: [mic, cam].some(({ control }) => control.state.status === 'starting'),
    retry: () => {
      mic.retry();
      cam.retry();
    },
    choice: () => ({
      media: {
        mic: usable(mic.control),
        cam: usable(cam.control),
        micId: mic.control.id,
        camId: cam.control.id,
      },
      remember: troubles.length === 0,
    }),
  };
}
