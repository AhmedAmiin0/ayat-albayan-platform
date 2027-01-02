import {
  BOTH_ON,
  type MediaDevice,
  type RoomClient,
  type RoomSnapshot,
} from '@ab/web-kit/classroom/room/components/room-types';
import { useKeptPresses } from './press-memory';
import type { PressedDevices, RoomOptions } from './use-room.types';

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

interface PressedInput extends Pick<RoomOptions, 'media' | 'presses'> {
  room: string;
}

/**
 * The microphone and camera buttons. What each was last pressed to outlives a failed try, whose
 * next one starts by itself, and with the page's `presses` the room too: neither may open a device
 * the person had closed.
 */
export function usePressedDevices(input: PressedInput): PressedDevices {
  const { room, media = BOTH_ON, presses } = input;
  const own = useKeptPresses();
  const memory = presses ?? own;
  return {
    over: (chosen) => {
      const pressed = memory.of(room);
      if (Object.keys(pressed).length === 0) return chosen;
      return [{ ...BOTH_ON, ...chosen[0], ...pressed }];
    },
    toggle: (device, client) => {
      const { isOn, set } = DEVICES[device];
      const on = !isOn(client.snapshot());
      const before = memory.of(room)[device] ?? media[device];
      memory.keep(room, { [device]: on });
      return set(client, on).catch((error: unknown) => {
        // Refused, so the button never went on. A later press or a closed device stays as it is.
        if (memory.of(room)[device] && !isOver(client)) memory.keep(room, { [device]: before });
        throw error;
      });
    },
  };
}
