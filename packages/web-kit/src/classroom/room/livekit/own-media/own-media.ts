import { RoomEvent, type Room } from 'livekit-client';
import type { MediaDevice, MediaFailure } from '@ab/web-kit/classroom/room/components/room-types';
import { channel } from '@ab/web-kit/classroom/room/engine/channel';
import { cameraTurn } from './camera-turn';
import { keepDevices } from './keep-devices';
import { ownDevices } from './own-devices';
import type { KeptDevice, OwnMedia } from './own-media.types';
import { watchOwnMutes } from './own-mutes';
import { ownTracks } from './own-tracks';

/** One's own microphone and camera in a room; `changed` is told when `state` reads differently. */
export function ownMedia(room: Room, changed: () => void): OwnMedia {
  const over = new AbortController();
  const tracks = ownTracks(room);
  const mutes = watchOwnMutes(room);
  const failed = channel<MediaFailure>();
  const lost = channel<MediaFailure>();
  const devices = ownDevices(room, {
    changed,
    over: over.signal,
    self: mutes.self,
    opened: () => keeper.opened(),
    failed: failed.emit,
  });
  const camera = cameraTurn(room, changed, async () => {
    await devices.close('cam');
    await devices.open('cam').catch(() => undefined);
  });
  // A camera cannot be opened in the middle of a turn, and the side a turn has left is not dead.
  // The page's own close need not wait: a turn stops what it opens once the camera is closed.
  const inTurn = { mic: (job: () => Promise<void>) => job(), cam: camera.after };
  const isTurning = { mic: () => false, cam: camera.isTurning };
  const kept = (device: MediaDevice): KeptDevice => ({
    device,
    isOn: () => tracks.isOn(device),
    isDead: () => !isTurning[device]() && tracks.isDead(device),
    open: () => inTurn[device](() => devices.open(device)),
    close: () => devices.close(device),
  });
  const keeper = keepDevices({ mic: kept('mic'), cam: kept('cam') }, lost.emit);

  mutes.onLost(keeper.lost);
  // The browser lists its cameras once one of them was allowed.
  room.on(RoomEvent.LocalTrackPublished, () => void camera.count());

  return {
    state: () => ({ opening: devices.opening(), camTurn: camera.state() }),
    start: devices.start,
    press: (device, on) => {
      keeper.pressed(device);
      return inTurn[device](() => devices.set(device, on));
    },
    turnCamera: camera.turn,
    onStaff: mutes.onStaff,
    onFailed: failed.on,
    onLost: lost.on,
    stop: () => {
      over.abort();
      keeper.stop();
    },
  };
}
