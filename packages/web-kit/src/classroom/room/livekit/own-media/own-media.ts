import { RoomEvent, Track, type Room } from 'livekit-client';
import type { MediaDevice, MediaFailure } from '@ab/web-kit/classroom/room/components/room-types';
import { channel } from '@ab/web-kit/classroom/room/engine/channel';
import { cameraTurn } from './camera-turn';
import { keepDevices } from './keep-devices';
import { ownDevices } from './own-devices';
import type { KeptDevice, OwnMedia } from './own-media.types';
import { watchOwnMutes } from './own-mutes';

/** One's own microphone and camera in a room; `changed` is told when `state` reads differently. */
export function ownMedia(room: Room, changed: () => void): OwnMedia {
  const me = room.localParticipant;
  const mutes = watchOwnMutes(room);
  const devices = ownDevices(room, changed);
  const camera = cameraTurn(room, changed);
  const lost = channel<MediaFailure>();

  const isOn = {
    mic: () => me.isMicrophoneEnabled,
    cam: () => me.isCameraEnabled,
  };
  const isDead = {
    mic: () => trackOf(Track.Source.Microphone)?.readyState === 'ended',
    cam: () => {
      const track = trackOf(Track.Source.Camera);
      return track?.readyState === 'ended' || track?.muted === true;
    },
  };
  const trackOf = (source: Track.Source) => me.getTrackPublication(source)?.track?.mediaStreamTrack;
  const keep = (device: MediaDevice): KeptDevice => ({
    device,
    isOn: isOn[device],
    isDead: () => isOn[device]() && isDead[device](),
    open: () => mutes.self(device, () => devices.open(device)),
    close: () => mutes.self(device, () => devices.close(device)),
  });
  const keeper = keepDevices({ mic: keep('mic'), cam: keep('cam') }, lost.emit);

  mutes.onLost(keeper.lost);
  // The browser lists its cameras once one of them was allowed.
  room.on(RoomEvent.LocalTrackPublished, () => void camera.count());

  return {
    state: () => ({ opening: devices.opening(), camTurn: camera.state() }),
    start: devices.start,
    press: (device, on) => {
      keeper.pressed(device);
      const set = () => mutes.self(device, () => devices.set(device, on));
      return device === 'cam' ? camera.after(set) : set();
    },
    turnCamera: () => mutes.self('cam', camera.turn),
    onStaff: mutes.onStaff,
    onLost: lost.on,
    stop: keeper.stop,
  };
}
