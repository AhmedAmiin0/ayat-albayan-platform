import { useState } from 'react';
import type { RoomJoinResult } from '@ab/schedule';
import type {
  MediaDevice,
  MediaFailure,
  RoomSnapshot,
} from '@ab/web-kit/classroom/room/components/room-types';
import { mediaDeviceSchema, type DeviceTrouble } from './device-trouble.schemas';
import { devicesOn } from './devices-on';
import { mediaFault } from './media-fault';
import { useDeviceTrace } from './use-device-trace';

type Troubles = readonly DeviceTrouble[];

const without = (all: Troubles, devices: ReadonlySet<MediaDevice>): Troubles =>
  all.some(({ device }) => devices.has(device))
    ? all.filter(({ device }) => !devices.has(device))
    : all;

const inOrder = (all: Troubles): Troubles =>
  mediaDeviceSchema.options.flatMap((mine) => all.filter(({ device }) => device === mine));

/** What keeps one's own camera and microphone shut in this room, and a trace line for each. */
export function useDeviceTroubles(join: Pick<RoomJoinResult, 'room' | 'token' | 'role'>) {
  const [troubles, setTroubles] = useState<Troubles>([]);
  const trace = useDeviceTrace(join);
  // Microphone first, whichever was known first.
  const put = (next: DeviceTrouble) =>
    setTroubles((all) => inOrder([...without(all, new Set([next.device])), next]));
  return {
    troubles,
    trace,
    /** They did not open: at the join or on a press. */
    failed: (failure: MediaFailure) => {
      trace('failed', failure);
      put({ device: failure.device, kind: mediaFault(failure.error) });
    },
    /** It was open and stopped by itself; without the permission only the browser's steps help. */
    lost: (loss: MediaFailure) => {
      trace('lost', loss);
      const kind = mediaFault(loss.error) === 'denied' ? 'denied' : 'lost';
      put({ device: loss.device, kind });
    },
    /** A device that is on again is in no trouble, whoever opened it. */
    seen: (snap: RoomSnapshot) => setTroubles((all) => without(all, devicesOn(snap))),
    forget: (device: MediaDevice) => setTroubles((all) => without(all, new Set([device]))),
    close: () => setTroubles([]),
  };
}
