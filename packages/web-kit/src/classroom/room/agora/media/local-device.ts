import type { ILocalTrack } from 'agora-rtc-sdk-ng/esm';
import { isDeviceGone, namedDeviceError } from '@ab/web-kit/classroom/room/agora/sdk';
import { inTurn } from '@ab/web-kit/classroom/room/agora/wire';
import { refused } from '@ab/web-kit/classroom/room/engine';
import type { DeviceKit, DevicePorts, LocalDevice } from './media.types';

/** The chosen device, or the default one when it is not plugged in any more. */
async function openDevice<T extends ILocalTrack>(kit: DeviceKit<T>, id?: string): Promise<T> {
  try {
    return await kit.create(id);
  } catch (error) {
    if (id === undefined || !isDeviceGone(error)) throw namedDeviceError(error);
    return openDevice(kit);
  }
}

const succeeds = (job: Promise<void>): Promise<boolean> =>
  job.then(
    () => true,
    () => false,
  );

/** Opens and publishes; the room may be left while the browser asks or the track is on its way. */
async function publishDevice<T extends ILocalTrack>(
  open: () => Promise<T>,
  client: DevicePorts['client'],
  stayOpen: () => void,
): Promise<T> {
  const made = await open();
  try {
    stayOpen();
    await client.publish(made);
    stayOpen();
    return made;
  } catch (error) {
    made.close();
    throw error;
  }
}

/** A device opened on first use and published; its taps are done one after another. */
export function localDevice<T extends ILocalTrack>(
  kit: DeviceKit<T>,
  { client, changed }: DevicePorts,
): LocalDevice<T> {
  const turn = inTurn();
  let track: T | null = null;
  let on = false;
  let closed = false;

  const stayOpen = () => {
    if (closed) throw refused('Cancelled');
  };
  const open = async (deviceId?: string): Promise<void> => {
    const made = await publishDevice(() => openDevice(kit, deviceId), client, stayOpen);
    made.on('track-ended', lost);
    made.on('track-updated', changed);
    track = made;
  };
  const drop = async (): Promise<void> => {
    const gone = track;
    track = null;
    if (gone) await client.unpublish(gone).catch(() => undefined);
    gone?.close();
  };
  /** Unplugged: go on with the default device, as LiveKit does, or show it closed. */
  const lost = () =>
    void turn(async () => {
      const wasOn = on && !closed;
      await drop();
      on = wasOn && (await succeeds(open()));
      changed();
    });

  return {
    set: (next, deviceId) =>
      turn(async () => {
        if (track) await kit.turn(track, next);
        else if (next) await open(deviceId);
        on = next;
        changed();
      }),
    isOn: () => on,
    track: () => track,
    close: () => {
      closed = true;
      on = false;
      track?.close();
      track = null;
    },
  };
}
