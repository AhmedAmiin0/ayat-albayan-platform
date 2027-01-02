import { useState } from 'react';
import type { RoomJoinResult } from '@ab/schedule';
import type {
  MediaDevice,
  MediaFailure,
  RoomSnapshot,
} from '@ab/web-kit/classroom/room/components/room-types';
import type { DeviceTrouble } from './device-trouble.schemas';
import { mediaFault } from './media-fault';
import { useDeviceTrace } from './use-device-trace';

type Troubles = readonly DeviceTrouble[];

const without = (all: Troubles, devices: ReadonlySet<MediaDevice>): Troubles =>
  all.some(({ device }) => devices.has(device))
    ? all.filter(({ device }) => !devices.has(device))
    : all;

const onIn = ({ micOn, camOn }: RoomSnapshot): ReadonlySet<MediaDevice> =>
  new Set<MediaDevice>([...(micOn ? ['mic' as const] : []), ...(camOn ? ['cam' as const] : [])]);

/** What keeps one's own camera and microphone shut in this room, and a trace line for each. */
export function useDeviceTroubles(join: Pick<RoomJoinResult, 'room' | 'token' | 'role'>) {
  const [troubles, setTroubles] = useState<Troubles>([]);
  const trace = useDeviceTrace(join);
  const put = (next: Troubles) => {
    const devices = new Set(next.map(({ device }) => device));
    setTroubles((all) => [...without(all, devices), ...next]);
  };
  return {
    troubles,
    trace,
    /** They did not open: at the join or on a press. */
    failed: (failures: readonly MediaFailure[]) => {
      failures.forEach((failure) => trace('failed', failure));
      put(failures.map(({ device, error }) => ({ device, kind: mediaFault(error) })));
    },
    /** It was open and stopped by itself; without the permission only the browser's steps help. */
    lost: (loss: MediaFailure) => {
      trace('lost', loss);
      const kind = mediaFault(loss.error) === 'denied' ? 'denied' : 'lost';
      put([{ device: loss.device, kind }]);
    },
    /** A device that is on again is in no trouble, whoever opened it. */
    seen: (snap: RoomSnapshot) => setTroubles((all) => without(all, onIn(snap))),
    forget: (device: MediaDevice) => setTroubles((all) => without(all, new Set([device]))),
    close: () => setTroubles([]),
  };
}
