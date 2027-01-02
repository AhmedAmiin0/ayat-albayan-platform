import type { Room } from 'livekit-client';
import type { MediaChoice, MediaDevice } from '@ab/web-kit/classroom/room/components/room-types';
import { firstOpen } from './first-open';
import type { OwnDevices, OwnDevicesInput, Opening } from './own-media.types';
import { ownTracks } from './own-tracks';

/**
 * One's own microphone and camera. `start` opens what the page chose once the room is connected,
 * neither waiting for the other's question. What was closed since the join began stays closed, also
 * while a question is up. Once the room is over nothing is opened, and nobody is told.
 */
export function ownDevices(room: Pick<Room, 'localParticipant'>, on: OwnDevicesInput): OwnDevices {
  const tracks = ownTracks(room);
  const closed = { mic: false, cam: false };
  let asking = 0;
  const isOver = () => on.over.aborted;
  const first = firstOpen(room, (device) => !closed[device] && !isOver(), on.over);

  const bringUp = async (opening: Opening) => {
    const { device } = opening;
    if (tracks.isKnown(device)) await tracks.press(device, true);
    else await first(opening);
    // Closed while it went live: until then the room had nothing to close.
    if (closed[device]) await tracks.press(device, false);
  };
  const count = (by: 1 | -1) => {
    asking += by;
    on.changed();
  };
  const ask = async (opening: Opening): Promise<void> => {
    if (isOver()) return;
    count(1);
    try {
      await on.self(opening.device, () => bringUp(opening));
      on.opened();
    } catch (error) {
      if (!isOver()) throw error;
    } finally {
      count(-1);
    }
  };
  const open = (device: MediaDevice) => ask({ device });
  const close = (device: MediaDevice) => on.self(device, () => tracks.press(device, false));
  const attempt = async (chosen: boolean, opening: Opening): Promise<void> => {
    if (!chosen || closed[opening.device]) return;
    await ask(opening).catch((error: unknown) => on.failed({ device: opening.device, error }));
  };
  return {
    opening: () => asking > 0,
    open,
    close,
    set: async (device, next) => {
      closed[device] = !next;
      await (next ? open : close)(device);
    },
    // Only what the device check left on (staff: both); a chosen device is asked for by id.
    start: async ({ mic, cam, micId, camId }: MediaChoice) => {
      await Promise.all([
        attempt(mic, { device: 'mic', deviceId: micId }),
        attempt(cam, { device: 'cam', deviceId: camId }),
      ]);
    },
  };
}
