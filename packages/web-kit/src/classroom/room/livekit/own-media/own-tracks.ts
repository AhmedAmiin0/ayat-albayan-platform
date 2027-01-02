import { Track, type Room } from 'livekit-client';
import type { MediaDevice } from '@ab/web-kit/classroom/room/components/room-types';
import type { OwnTracks } from './own-media.types';

type Gone = (track: MediaStreamTrack | undefined) => boolean;

const isEnded: Gone = (track) => track?.readyState === 'ended';
// A phone's system holds a camera back by muting it; livekit-client restarts a muted microphone.
const IS_GONE: Readonly<Record<MediaDevice, Gone>> = {
  mic: isEnded,
  cam: (track) => isEnded(track) || track?.muted === true,
};

/** One's own microphone and camera as livekit-client keeps them, by the room's names. */
export function ownTracks({ localParticipant: me }: Pick<Room, 'localParticipant'>): OwnTracks {
  const publication = {
    mic: () => me.getTrackPublication(Track.Source.Microphone),
    cam: () => me.getTrackPublication(Track.Source.Camera),
  };
  const isOn = {
    mic: () => me.isMicrophoneEnabled,
    cam: () => me.isCameraEnabled,
  };
  const press = {
    mic: (on: boolean) => me.setMicrophoneEnabled(on),
    cam: (on: boolean) => me.setCameraEnabled(on),
  };
  return {
    isKnown: (device) => publication[device]() !== undefined,
    isOn: (device) => isOn[device](),
    isDead: (device) =>
      isOn[device]() && IS_GONE[device](publication[device]()?.track?.mediaStreamTrack),
    press: async (device, on) => {
      await press[device](on);
    },
  };
}
