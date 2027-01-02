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
  /** Wanted and not in trouble: one that did not open is off, and its button asks for it again. */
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

function useDevice(device: MediaDevice, { onFault, ...first }: DeviceInput) {
  const [pick, setPick] = useState<Pick>({ ...first, attempt: 0 });
  const { on: enabled, id: deviceId, attempt } = pick;
  const state = useMediaProbe({ device, enabled, deviceId, attempt, onFault });
  const trouble = troubleOf(device, state);
  const on = pick.on && trouble === null;
  const control: DeviceControl = {
    device,
    on,
    id: pick.id,
    state,
    trouble,
    toggle: () => setPick((p) => bump(p, { on: !on })),
    choose: (next) => setPick((p) => bump(p, { id: next })),
  };
  return { control, retry: () => setPick((p) => bump(p, {})) };
}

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
        mic: mic.control.on,
        cam: cam.control.on,
        micId: mic.control.id,
        camId: cam.control.id,
      },
      remember: troubles.length === 0,
    }),
  };
}
