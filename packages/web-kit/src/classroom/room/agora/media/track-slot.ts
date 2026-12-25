import type { ILocalTrack } from 'agora-rtc-sdk-ng/esm';
import { isDeviceGone, namedDeviceError } from '@ab/web-kit/classroom/room/agora/sdk';
import { refused } from '@ab/web-kit/classroom/room/engine';
import type { DeviceKit, DevicePorts, TrackSlot } from './media.types';
import { onceStored } from './once-stored';

/** The chosen device, or the default one when it is not plugged in any more. */
async function openDevice<T extends ILocalTrack>(kit: DeviceKit<T>, id?: string): Promise<T> {
  try {
    return await kit.create(id);
  } catch (error) {
    if (id === undefined || !isDeviceGone(error)) throw namedDeviceError(error);
    return openDevice(kit);
  }
}

/** Whether it turned; false once it is unplugged, since a closed camera is opened anew. */
async function turned(turn: Promise<void>): Promise<boolean> {
  try {
    await turn;
    return true;
  } catch (error) {
    if (isDeviceGone(error)) return false;
    throw namedDeviceError(error);
  }
}

async function retire(client: DevicePorts['client'], track: ILocalTrack): Promise<void> {
  await client.unpublish(track).catch(() => undefined);
  track.close();
}

/** Opens and publishes; the room may be left while the browser asks or the track is on its way. */
async function publishDevice<T extends ILocalTrack>(
  open: () => Promise<T>,
  client: DevicePorts['client'],
  stayOpen: () => void,
): Promise<T> {
  // The other device's prompt may have taken until after the leave.
  stayOpen();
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

/** The one track of a device: opened and published, turned on and off, given up. */
export function trackSlot<T extends ILocalTrack>(
  kit: DeviceKit<T>,
  { client, changed }: DevicePorts,
  lost: () => void,
): TrackSlot<T> {
  let track: T | null = null;
  let closed = false;

  const stayOpen = () => {
    if (closed) throw refused('Cancelled');
  };
  /** A camera the browser hands over after the room was left: closing the track missed it. */
  const leftOff = (mine: T) => {
    if (closed) mine.getMediaStreamTrack().stop();
    stayOpen();
  };
  const open = async (deviceId?: string): Promise<void> => {
    track = await publishDevice(() => openDevice(kit, deviceId), client, stayOpen);
    track.on('track-ended', lost);
    track.on('track-updated', onceStored(changed));
  };
  const drop = async (): Promise<void> => {
    const gone = track;
    track = null;
    if (gone) await retire(client, gone);
  };
  const flip = async (mine: T, on: boolean): Promise<void> => {
    const done = await turned(kit.turn(mine, on)).finally(() => leftOff(mine));
    if (done) return;
    await drop();
    if (on) await open();
  };

  return {
    open,
    drop,
    turn: async (on, deviceId) => {
      if (track) await flip(track, on);
      else if (on) await open(deviceId);
    },
    track: () => track,
    close: () => {
      closed = true;
      track?.close();
      track = null;
    },
  };
}
