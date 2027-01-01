import { useRef } from 'react';
import {
  BOTH_ON,
  type MediaChoice,
  type MediaDevice,
  type RoomClient,
  type RoomSnapshot,
} from '@ab/web-kit/classroom/room/components/room-types';
import type { PressedDevices } from './use-room.types';

interface Device {
  isOn: (snap: RoomSnapshot) => boolean;
  set: (client: RoomClient, on: boolean) => Promise<void>;
}

const DEVICES = {
  mic: { isOn: (snap) => snap.micOn, set: (client, on) => client.setMic(on) },
  cam: { isOn: (snap) => snap.camOn, set: (client, on) => client.setCamera(on) },
} satisfies Record<MediaDevice, Device>;

/** A room that is over drops the presses it had no time for: that is not a refusal. */
const isOver = (client: RoomClient): boolean => client.snapshot().status === 'ended';

/**
 * The microphone and camera buttons. What each was last pressed to outlives a failed try: the
 * next one starts by itself, so it must never open a device the person had closed.
 */
export function usePressedDevices(media: MediaChoice = BOTH_ON): PressedDevices {
  const pressed = useRef<Partial<Record<MediaDevice, boolean>>>({});
  return {
    over: (own) =>
      Object.keys(pressed.current).length === 0
        ? own
        : [{ ...BOTH_ON, ...own[0], ...pressed.current }],
    toggle: (device, client) => {
      const { isOn, set } = DEVICES[device];
      const on = !isOn(client.snapshot());
      const before = pressed.current[device] ?? media[device];
      pressed.current[device] = on;
      return set(client, on).catch((error: unknown) => {
        // Refused, so the button never went on. A later press or a closed device stays as it is.
        if (pressed.current[device] && !isOver(client)) pressed.current[device] = before;
        throw error;
      });
    },
  };
}
