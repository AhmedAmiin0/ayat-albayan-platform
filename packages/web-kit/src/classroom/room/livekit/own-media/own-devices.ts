import type { Room } from 'livekit-client';
import type {
  MediaChoice,
  MediaDevice,
  MediaFailure,
} from '@ab/web-kit/classroom/room/components/room-types';
import type { OwnDevices } from './own-media.types';

interface Opening {
  device: MediaDevice;
  deviceId: string | undefined;
}

/**
 * One's own microphone and camera. `start` opens what the page chose once the room is connected,
 * neither waiting for the other's question. What was closed since the join began stays closed, also
 * while a question is up. `changed` is told when a request to the browser begins and ends.
 */
export function ownDevices(
  { localParticipant: me }: Pick<Room, 'localParticipant'>,
  changed: () => void,
): OwnDevices {
  const closed = { mic: false, cam: false };
  let asking = 0;
  const press = {
    mic: (on: boolean, deviceId?: string) =>
      me.setMicrophoneEnabled(on, ...(deviceId ? [{ deviceId }] : [])),
    cam: (on: boolean, deviceId?: string) =>
      me.setCameraEnabled(on, ...(deviceId ? [{ deviceId }] : [])),
  };
  const ask = async ({ device, deviceId }: Opening): Promise<void> => {
    asking += 1;
    changed();
    try {
      await press[device](true, deviceId);
    } finally {
      asking -= 1;
      changed();
    }
  };
  const open = (device: MediaDevice) => ask({ device, deviceId: undefined });
  const close = async (device: MediaDevice) => void (await press[device](false));
  const attempt = async (chosen: boolean, opening: Opening): Promise<MediaFailure[]> => {
    if (!chosen || closed[opening.device]) return [];
    try {
      await ask(opening);
      return [];
    } catch (error) {
      return [{ device: opening.device, error }];
    }
  };
  return {
    opening: () => asking > 0,
    open,
    close,
    set: async (device, on) => {
      closed[device] = !on;
      await (on ? open : close)(device);
    },
    // Only what the device check left on (staff: both); a chosen device is asked for by id.
    start: async (media: MediaChoice) => {
      const failures = await Promise.all([
        attempt(media.mic, { device: 'mic', deviceId: media.micId }),
        attempt(media.cam, { device: 'cam', deviceId: media.camId }),
      ]);
      return failures.flat();
    },
  };
}
